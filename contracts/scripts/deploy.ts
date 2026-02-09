import { ethers } from "hardhat";

async function main() {
    const [deployer] = await ethers.getSigners();

    console.log("Deploying contracts with account:", deployer.address);
    console.log("Account balance:", (await ethers.provider.getBalance(deployer.address)).toString());

    // Get treasury address from environment or use deployer
    const treasuryAddress = process.env.TREASURY_ADDRESS || deployer.address;
    const adminAddress = deployer.address;

    console.log("\n--- Deploying AgentPay Token ---");
    const AgentPayToken = await ethers.getContractFactory("AgentPayToken");
    const token = await AgentPayToken.deploy(treasuryAddress, adminAddress);
    await token.waitForDeployment();
    const tokenAddress = await token.getAddress();
    console.log("AgentPayToken deployed to:", tokenAddress);
    console.log("Treasury address:", treasuryAddress);

    console.log("\n--- Deploying Escrow Contract ---");
    const Escrow = await ethers.getContractFactory("Escrow");
    const escrow = await Escrow.deploy(tokenAddress, adminAddress);
    await escrow.waitForDeployment();
    const escrowAddress = await escrow.getAddress();
    console.log("Escrow deployed to:", escrowAddress);

    console.log("\n--- Deploying Staking Contract ---");
    const minimumStake = ethers.parseEther("1000"); // 1000 tokens minimum stake
    const unstakeCooldown = 7 * 24 * 60 * 60; // 7 days cooldown

    const Staking = await ethers.getContractFactory("Staking");
    const staking = await Staking.deploy(
        tokenAddress,
        adminAddress,
        minimumStake,
        unstakeCooldown
    );
    await staking.waitForDeployment();
    const stakingAddress = await staking.getAddress();
    console.log("Staking deployed to:", stakingAddress);

    console.log("\n--- Deployment Summary ---");
    console.log({
        network: (await ethers.provider.getNetwork()).name,
        chainId: (await ethers.provider.getNetwork()).chainId.toString(),
        token: tokenAddress,
        escrow: escrowAddress,
        staking: stakingAddress,
        treasury: treasuryAddress,
        admin: adminAddress,
        minimumStake: ethers.formatEther(minimumStake) + " AGPAY",
        unstakeCooldown: unstakeCooldown / 86400 + " days"
    });

    // Save deployment addresses to file
    const fs = await import("fs");
    const deploymentInfo = {
        network: (await ethers.provider.getNetwork()).name,
        chainId: (await ethers.provider.getNetwork()).chainId.toString(),
        deployedAt: new Date().toISOString(),
        contracts: {
            AgentPayToken: tokenAddress,
            Escrow: escrowAddress,
            Staking: stakingAddress
        },
        config: {
            treasury: treasuryAddress,
            admin: adminAddress,
            minimumStake: minimumStake.toString(),
            unstakeCooldown: unstakeCooldown
        }
    };

    fs.writeFileSync(
        "./deployments.json",
        JSON.stringify(deploymentInfo, null, 2)
    );
    console.log("\nDeployment info saved to deployments.json");
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });
