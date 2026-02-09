// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/utils/Pausable.sol";
import "@openzeppelin/contracts/utils/structs/EnumerableSet.sol";

/**
 * @title Staking
 * @dev Staking contract for AI agents in the AgentPay ecosystem
 * - Agents must stake tokens to participate
 * - Slashing for malicious behavior (capped at 50%)
 * - Rewards for good performance
 * - Gas-optimized with EnumerableSet and struct packing
 */
contract Staking is ReentrancyGuard, AccessControl, Pausable {
    using SafeERC20 for IERC20;
    using EnumerableSet for EnumerableSet.AddressSet;

    bytes32 public constant ADMIN_ROLE = keccak256("ADMIN_ROLE");
    bytes32 public constant SLASHER_ROLE = keccak256("SLASHER_ROLE");
    bytes32 public constant REWARDER_ROLE = keccak256("REWARDER_ROLE");

    // Maximum slash percentage per single slash (50%)
    uint256 public constant MAX_SLASH_PERCENT = 50;

    IERC20 public immutable stakingToken;

    uint256 public minimumStake;
    uint256 public unstakeCooldown;

    // Gas-optimized struct packing
    struct StakeInfo {
        uint128 amount;              // 16 bytes - max ~340B tokens with 18 decimals
        uint128 rewardsEarned;       // 16 bytes - slot 1 complete
        uint48 stakedAt;             // 6 bytes  - slot 2
        uint48 unstakeRequestedAt;   // 6 bytes  - slot 2
        uint16 slashCount;           // 2 bytes  - slot 2 (max 65535 slashes)
        bool isActive;               // 1 byte   - slot 2
        // 1 byte padding - slot 2 complete
    }

    mapping(address => StakeInfo) public stakes;
    
    // Use EnumerableSet instead of unbounded array
    EnumerableSet.AddressSet private _stakers;

    uint256 public totalStaked;
    uint256 public rewardPool;

    // Events
    event Staked(address indexed agent, uint256 amount, uint256 totalStake);
    event UnstakeRequested(address indexed agent, uint256 amount);
    event UnstakeCancelled(address indexed agent);
    event Unstaked(address indexed agent, uint256 amount);
    event Slashed(address indexed agent, uint256 amount, string reason);
    event Rewarded(address indexed agent, uint256 amount);
    event RewardPoolFunded(uint256 amount);
    event MinimumStakeUpdated(uint256 oldValue, uint256 newValue);
    event CooldownUpdated(uint256 oldValue, uint256 newValue);

    constructor(
        address _stakingToken,
        address admin,
        uint256 _minimumStake,
        uint256 _unstakeCooldown
    ) {
        require(_stakingToken != address(0), "Invalid token address");
        require(admin != address(0), "Invalid admin address");
        require(_minimumStake > 0, "Minimum stake must be > 0");
        require(_unstakeCooldown >= 1 hours, "Cooldown must be >= 1 hour");

        stakingToken = IERC20(_stakingToken);
        minimumStake = _minimumStake;
        unstakeCooldown = _unstakeCooldown;

        _grantRole(DEFAULT_ADMIN_ROLE, admin);
        _grantRole(ADMIN_ROLE, admin);
        _grantRole(SLASHER_ROLE, admin);
        _grantRole(REWARDER_ROLE, admin);
    }

    /**
     * @dev Stake tokens to become an active agent
     * @param amount Amount of tokens to stake
     */
    function stake(uint256 amount) external nonReentrant whenNotPaused {
        require(amount > 0, "Amount must be greater than 0");
        require(amount <= type(uint128).max, "Amount exceeds maximum");

        StakeInfo storage stakeInfo = stakes[msg.sender];
        
        // Prevent re-staking during cooldown to avoid timestamp manipulation
        require(stakeInfo.unstakeRequestedAt == 0, "Cancel unstake first");

        uint128 newAmount = stakeInfo.amount + uint128(amount);
        
        // Add to stakers set (no-op if already exists)
        _stakers.add(msg.sender);

        // Only update stakedAt for first-time stakers
        if (stakeInfo.amount == 0) {
            stakeInfo.stakedAt = uint48(block.timestamp);
        }
        
        stakeInfo.amount = newAmount;
        totalStaked += amount;

        // Activate if meets minimum stake
        if (newAmount >= minimumStake) {
            stakeInfo.isActive = true;
        }

        stakingToken.safeTransferFrom(msg.sender, address(this), amount);

        emit Staked(msg.sender, amount, newAmount);
    }

    /**
     * @dev Request to unstake tokens (starts cooldown)
     */
    function requestUnstake() external whenNotPaused {
        StakeInfo storage stakeInfo = stakes[msg.sender];

        require(stakeInfo.amount > 0, "No stake to unstake");
        require(stakeInfo.unstakeRequestedAt == 0, "Unstake already requested");

        stakeInfo.unstakeRequestedAt = uint48(block.timestamp);
        stakeInfo.isActive = false;

        emit UnstakeRequested(msg.sender, stakeInfo.amount);
    }

    /**
     * @dev Complete unstake after cooldown period
     */
    function unstake() external nonReentrant whenNotPaused {
        StakeInfo storage stakeInfo = stakes[msg.sender];

        require(stakeInfo.amount > 0, "No stake to unstake");
        require(stakeInfo.unstakeRequestedAt > 0, "Unstake not requested");
        require(
            block.timestamp >= stakeInfo.unstakeRequestedAt + unstakeCooldown,
            "Cooldown not complete"
        );

        uint256 amount = stakeInfo.amount;
        
        // Reset stake info
        stakeInfo.amount = 0;
        stakeInfo.unstakeRequestedAt = 0;
        stakeInfo.isActive = false;
        stakeInfo.stakedAt = 0;
        totalStaked -= amount;

        // Remove from stakers set
        _stakers.remove(msg.sender);

        stakingToken.safeTransfer(msg.sender, amount);

        emit Unstaked(msg.sender, amount);
    }

    /**
     * @dev Cancel unstake request and reactivate stake
     */
    function cancelUnstake() external whenNotPaused {
        StakeInfo storage stakeInfo = stakes[msg.sender];

        require(stakeInfo.unstakeRequestedAt > 0, "No unstake request");

        stakeInfo.unstakeRequestedAt = 0;

        if (stakeInfo.amount >= minimumStake) {
            stakeInfo.isActive = true;
        }

        emit UnstakeCancelled(msg.sender);
    }

    /**
     * @dev Slash an agent's stake for malicious behavior (capped at 50%)
     * @param agent Address of the agent to slash
     * @param amount Amount to slash
     * @param reason Reason for slashing
     */
    function slash(
        address agent,
        uint256 amount,
        string calldata reason
    ) external onlyRole(SLASHER_ROLE) nonReentrant {
        StakeInfo storage stakeInfo = stakes[agent];
        
        require(stakeInfo.amount > 0, "No stake to slash");
        
        // Cap slash at MAX_SLASH_PERCENT of current stake
        uint256 maxSlash = (uint256(stakeInfo.amount) * MAX_SLASH_PERCENT) / 100;
        uint256 actualSlash = amount > maxSlash ? maxSlash : amount;
        
        require(actualSlash > 0, "Slash amount too small");

        stakeInfo.amount -= uint128(actualSlash);
        stakeInfo.slashCount++;
        totalStaked -= actualSlash;

        // Deactivate if below minimum
        if (stakeInfo.amount < minimumStake) {
            stakeInfo.isActive = false;
        }

        // Slashed tokens go to reward pool
        rewardPool += actualSlash;

        emit Slashed(agent, actualSlash, reason);
    }

    /**
     * @dev Reward an agent for good performance
     * @param agent Address of the agent to reward
     * @param amount Amount to reward
     */
    function reward(address agent, uint256 amount)
        external
        onlyRole(REWARDER_ROLE)
        nonReentrant
    {
        require(amount <= rewardPool, "Insufficient reward pool");
        require(stakes[agent].isActive, "Agent not active");
        require(amount <= type(uint128).max, "Amount exceeds maximum");

        StakeInfo storage stakeInfo = stakes[agent];
        stakeInfo.rewardsEarned += uint128(amount);
        rewardPool -= amount;

        stakingToken.safeTransfer(agent, amount);

        emit Rewarded(agent, amount);
    }

    /**
     * @dev Fund the reward pool
     * @param amount Amount to add to reward pool
     */
    function fundRewardPool(uint256 amount) external nonReentrant {
        require(amount > 0, "Amount must be greater than 0");

        rewardPool += amount;
        stakingToken.safeTransferFrom(msg.sender, address(this), amount);

        emit RewardPoolFunded(amount);
    }

    /**
     * @dev Check if an agent is eligible to work (has active stake)
     * @param agent Address to check
     */
    function isEligible(address agent) external view returns (bool) {
        return stakes[agent].isActive && stakes[agent].amount >= minimumStake;
    }

    /**
     * @dev Get stake info for an agent
     * @param agent Address to query
     */
    function getStakeInfo(address agent) external view returns (StakeInfo memory) {
        return stakes[agent];
    }

    /**
     * @dev Get total number of stakers
     */
    function getStakerCount() external view returns (uint256) {
        return _stakers.length();
    }

    /**
     * @dev Get staker at index (for enumeration)
     * @param index Index in stakers set
     */
    function getStakerAt(uint256 index) external view returns (address) {
        require(index < _stakers.length(), "Index out of bounds");
        return _stakers.at(index);
    }

    /**
     * @dev Check if address is a staker
     * @param account Address to check
     */
    function isStaker(address account) external view returns (bool) {
        return _stakers.contains(account);
    }

    /**
     * @dev Update minimum stake requirement
     * @param _minimumStake New minimum stake
     */
    function setMinimumStake(uint256 _minimumStake) external onlyRole(ADMIN_ROLE) {
        require(_minimumStake > 0, "Minimum stake must be > 0");
        uint256 oldValue = minimumStake;
        minimumStake = _minimumStake;
        emit MinimumStakeUpdated(oldValue, _minimumStake);
    }

    /**
     * @dev Update unstake cooldown period
     * @param _unstakeCooldown New cooldown in seconds
     */
    function setUnstakeCooldown(uint256 _unstakeCooldown) external onlyRole(ADMIN_ROLE) {
        require(_unstakeCooldown >= 1 hours, "Cooldown must be >= 1 hour");
        uint256 oldValue = unstakeCooldown;
        unstakeCooldown = _unstakeCooldown;
        emit CooldownUpdated(oldValue, _unstakeCooldown);
    }

    /**
     * @dev Pause contract
     */
    function pause() external onlyRole(ADMIN_ROLE) {
        _pause();
    }

    /**
     * @dev Unpause contract
     */
    function unpause() external onlyRole(ADMIN_ROLE) {
        _unpause();
    }
}
