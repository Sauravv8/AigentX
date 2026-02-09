import { expect } from "chai";
import { ethers } from "hardhat";
import { AgentPayToken, Escrow, Staking } from "../typechain-types";
import { SignerWithAddress } from "@nomicfoundation/hardhat-ethers/signers";

describe("AgentPay Contracts", function () {
    let token: AgentPayToken;
    let escrow: Escrow;
    let staking: Staking;
    let admin: SignerWithAddress;
    let treasury: SignerWithAddress;
    let client: SignerWithAddress;
    let agent: SignerWithAddress;
    let other: SignerWithAddress;

    const INITIAL_SUPPLY = ethers.parseEther("1000000000"); // 1 billion
    const MINIMUM_STAKE = ethers.parseEther("1000");
    const UNSTAKE_COOLDOWN = 7 * 24 * 60 * 60; // 7 days

    beforeEach(async function () {
        [admin, treasury, client, agent, other] = await ethers.getSigners();

        // Deploy Token
        const TokenFactory = await ethers.getContractFactory("AgentPayToken");
        token = await TokenFactory.deploy(treasury.address, admin.address);
        await token.waitForDeployment();

        // Deploy Escrow
        const EscrowFactory = await ethers.getContractFactory("Escrow");
        escrow = await EscrowFactory.deploy(await token.getAddress(), admin.address);
        await escrow.waitForDeployment();

        // Deploy Staking
        const StakingFactory = await ethers.getContractFactory("Staking");
        staking = await StakingFactory.deploy(
            await token.getAddress(),
            admin.address,
            MINIMUM_STAKE,
            UNSTAKE_COOLDOWN
        );
        await staking.waitForDeployment();

        // Transfer tokens to client and agent for testing
        await token.connect(treasury).transfer(client.address, ethers.parseEther("100000"));
        await token.connect(treasury).transfer(agent.address, ethers.parseEther("100000"));
    });

    describe("AgentPayToken", function () {
        it("should have correct initial supply minted to treasury", async function () {
            expect(await token.balanceOf(treasury.address)).to.be.closeTo(
                INITIAL_SUPPLY - ethers.parseEther("200000"), // Minus transferred to client/agent
                ethers.parseEther("1")
            );
        });

        it("should have correct name and symbol", async function () {
            expect(await token.name()).to.equal("AgentPay Token");
            expect(await token.symbol()).to.equal("AGPAY");
        });

        it("should allow admin to pause and unpause", async function () {
            await token.connect(admin).pause();
            await expect(token.connect(treasury).transfer(client.address, 100))
                .to.be.revertedWithCustomError(token, "EnforcedPause");

            await token.connect(admin).unpause();
            await expect(token.connect(treasury).transfer(client.address, 100))
                .to.not.be.reverted;
        });

        it("should not allow non-admin to mint", async function () {
            await expect(token.connect(other).mint(other.address, 100))
                .to.be.reverted;
        });

        it("should allow admin to mint", async function () {
            await token.connect(admin).mint(other.address, ethers.parseEther("1000"));
            expect(await token.balanceOf(other.address)).to.equal(ethers.parseEther("1000"));
        });
    });

    describe("Escrow", function () {
        const ORDER_AMOUNT = ethers.parseEther("1000");
        const TIMEOUT = 3600; // 1 hour

        beforeEach(async function () {
            // Approve escrow to spend client's tokens
            await token.connect(client).approve(await escrow.getAddress(), ORDER_AMOUNT * 10n);
        });

        it("should create an order", async function () {
            const tx = await escrow.connect(client).createOrder(agent.address, ORDER_AMOUNT, TIMEOUT);
            await expect(tx)
                .to.emit(escrow, "OrderCreated")
                .withArgs(0, client.address, agent.address, ORDER_AMOUNT, TIMEOUT);

            const order = await escrow.getOrder(0);
            expect(order.client).to.equal(client.address);
            expect(order.serviceProvider).to.equal(agent.address);
            expect(order.amount).to.equal(ORDER_AMOUNT);
            expect(order.status).to.equal(0); // Created
        });

        it("should lock payment", async function () {
            await escrow.connect(client).createOrder(agent.address, ORDER_AMOUNT, TIMEOUT);

            const clientBalanceBefore = await token.balanceOf(client.address);
            await escrow.connect(client).lockPayment(0);

            expect(await token.balanceOf(client.address)).to.equal(clientBalanceBefore - ORDER_AMOUNT);
            expect(await token.balanceOf(await escrow.getAddress())).to.equal(ORDER_AMOUNT);

            const order = await escrow.getOrder(0);
            expect(order.status).to.equal(1); // Locked
        });

        it("should release payment with IPFS hash", async function () {
            await escrow.connect(client).createOrder(agent.address, ORDER_AMOUNT, TIMEOUT);
            await escrow.connect(client).lockPayment(0);

            const agentBalanceBefore = await token.balanceOf(agent.address);
            const ipfsHash = "QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG";

            await expect(escrow.connect(client).releasePayment(0, ipfsHash))
                .to.emit(escrow, "PaymentReleased")
                .withArgs(0, agent.address, ORDER_AMOUNT);

            expect(await token.balanceOf(agent.address)).to.equal(agentBalanceBefore + ORDER_AMOUNT);

            const order = await escrow.getOrder(0);
            expect(order.status).to.equal(2); // Completed
            expect(order.ipfsHash).to.equal(ipfsHash);
        });

        it("should refund after timeout", async function () {
            await escrow.connect(client).createOrder(agent.address, ORDER_AMOUNT, TIMEOUT);
            await escrow.connect(client).lockPayment(0);

            // Time travel past timeout
            await ethers.provider.send("evm_increaseTime", [TIMEOUT + 1]);
            await ethers.provider.send("evm_mine", []);

            const clientBalanceBefore = await token.balanceOf(client.address);

            await expect(escrow.connect(client).refundPayment(0))
                .to.emit(escrow, "PaymentRefunded")
                .withArgs(0, client.address, ORDER_AMOUNT);

            expect(await token.balanceOf(client.address)).to.equal(clientBalanceBefore + ORDER_AMOUNT);

            const order = await escrow.getOrder(0);
            expect(order.status).to.equal(3); // Refunded
        });

        it("should not allow refund before timeout", async function () {
            await escrow.connect(client).createOrder(agent.address, ORDER_AMOUNT, TIMEOUT);
            await escrow.connect(client).lockPayment(0);

            await expect(escrow.connect(client).refundPayment(0))
                .to.be.revertedWith("Timeout not reached");
        });

        it("should handle disputes", async function () {
            await escrow.connect(client).createOrder(agent.address, ORDER_AMOUNT, TIMEOUT);
            await escrow.connect(client).lockPayment(0);

            await expect(escrow.connect(client).disputeOrder(0))
                .to.emit(escrow, "OrderDisputed")
                .withArgs(0);

            const order = await escrow.getOrder(0);
            expect(order.status).to.equal(4); // Disputed

            // Admin resolves in favor of provider
            const agentBalanceBefore = await token.balanceOf(agent.address);
            await escrow.connect(admin).resolveDispute(0, true);
            expect(await token.balanceOf(agent.address)).to.equal(agentBalanceBefore + ORDER_AMOUNT);
        });
    });

    describe("Staking", function () {
        const STAKE_AMOUNT = ethers.parseEther("2000");

        beforeEach(async function () {
            // Approve staking contract
            await token.connect(agent).approve(await staking.getAddress(), STAKE_AMOUNT * 10n);
        });

        it("should allow staking", async function () {
            await expect(staking.connect(agent).stake(STAKE_AMOUNT))
                .to.emit(staking, "Staked")
                .withArgs(agent.address, STAKE_AMOUNT, STAKE_AMOUNT);

            const stakeInfo = await staking.getStakeInfo(agent.address);
            expect(stakeInfo.amount).to.equal(STAKE_AMOUNT);
            expect(stakeInfo.isActive).to.equal(true);
        });

        it("should check eligibility", async function () {
            expect(await staking.isEligible(agent.address)).to.equal(false);

            await staking.connect(agent).stake(STAKE_AMOUNT);
            expect(await staking.isEligible(agent.address)).to.equal(true);
        });

        it("should require cooldown for unstaking", async function () {
            await staking.connect(agent).stake(STAKE_AMOUNT);

            await staking.connect(agent).requestUnstake();

            // Can't unstake immediately
            await expect(staking.connect(agent).unstake())
                .to.be.revertedWith("Cooldown not complete");

            // Time travel past cooldown
            await ethers.provider.send("evm_increaseTime", [UNSTAKE_COOLDOWN + 1]);
            await ethers.provider.send("evm_mine", []);

            const agentBalanceBefore = await token.balanceOf(agent.address);
            await staking.connect(agent).unstake();
            expect(await token.balanceOf(agent.address)).to.equal(agentBalanceBefore + STAKE_AMOUNT);
        });

        it("should allow slashing by admin", async function () {
            await staking.connect(agent).stake(STAKE_AMOUNT);

            const slashAmount = ethers.parseEther("500");
            await expect(staking.connect(admin).slash(agent.address, slashAmount, "Malicious behavior"))
                .to.emit(staking, "Slashed")
                .withArgs(agent.address, slashAmount, "Malicious behavior");

            const stakeInfo = await staking.getStakeInfo(agent.address);
            expect(stakeInfo.amount).to.equal(STAKE_AMOUNT - slashAmount);
            expect(stakeInfo.slashCount).to.equal(1);
            expect(await staking.rewardPool()).to.equal(slashAmount);
        });

        it("should deactivate agent if stake falls below minimum", async function () {
            await staking.connect(agent).stake(MINIMUM_STAKE);
            expect(await staking.isEligible(agent.address)).to.equal(true);

            // Slash below minimum
            await staking.connect(admin).slash(agent.address, ethers.parseEther("100"), "Minor violation");
            expect(await staking.isEligible(agent.address)).to.equal(false);
        });

        it("should allow rewarding active agents", async function () {
            await staking.connect(agent).stake(STAKE_AMOUNT);

            // Fund reward pool
            await token.connect(treasury).approve(await staking.getAddress(), ethers.parseEther("10000"));
            await staking.connect(treasury).fundRewardPool(ethers.parseEther("10000"));

            const rewardAmount = ethers.parseEther("100");
            const agentBalanceBefore = await token.balanceOf(agent.address);

            await expect(staking.connect(admin).reward(agent.address, rewardAmount))
                .to.emit(staking, "Rewarded")
                .withArgs(agent.address, rewardAmount);

            expect(await token.balanceOf(agent.address)).to.equal(agentBalanceBefore + rewardAmount);
        });
    });
});
