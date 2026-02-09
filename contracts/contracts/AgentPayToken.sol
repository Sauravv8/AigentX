// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/token/ERC20/extensions/ERC20Pausable.sol";
import "@openzeppelin/contracts/token/ERC20/extensions/ERC20Burnable.sol";
import "@openzeppelin/contracts/access/AccessControl.sol";

/**
 * @title AgentPayToken
 * @dev ERC20 token for the AgentPay ecosystem
 * - Pausable for emergency stops
 * - Burnable for supply management
 * - AccessControl for role-based permissions
 * - Treasury-only minting at deployment
 * - MAX_SUPPLY cap to prevent unlimited minting
 */
contract AgentPayToken is ERC20, ERC20Pausable, ERC20Burnable, AccessControl {
    bytes32 public constant PAUSER_ROLE = keccak256("PAUSER_ROLE");
    bytes32 public constant MINTER_ROLE = keccak256("MINTER_ROLE");

    uint256 public constant INITIAL_SUPPLY = 1_000_000_000 * 10**18; // 1 billion tokens
    uint256 public constant MAX_SUPPLY = 10_000_000_000 * 10**18;    // 10 billion cap

    /**
     * @dev Constructor mints initial supply to treasury
     * @param treasury Address to receive initial token supply
     * @param admin Address to receive admin role
     */
    constructor(address treasury, address admin) ERC20("AgentPay Token", "AGPAY") {
        require(treasury != address(0), "Treasury cannot be zero address");
        require(admin != address(0), "Admin cannot be zero address");

        _grantRole(DEFAULT_ADMIN_ROLE, admin);
        _grantRole(PAUSER_ROLE, admin);
        _grantRole(MINTER_ROLE, admin);

        // Mint initial supply to treasury
        _mint(treasury, INITIAL_SUPPLY);
    }

    /**
     * @dev Pause token transfers (emergency stop)
     */
    function pause() public onlyRole(PAUSER_ROLE) {
        _pause();
    }

    /**
     * @dev Unpause token transfers
     */
    function unpause() public onlyRole(PAUSER_ROLE) {
        _unpause();
    }

    /**
     * @dev Admin-only minting for future ecosystem needs
     * @param to Address to mint tokens to
     * @param amount Amount of tokens to mint
     */
    function mint(address to, uint256 amount) public onlyRole(MINTER_ROLE) {
        require(totalSupply() + amount <= MAX_SUPPLY, "Exceeds max supply");
        _mint(to, amount);
    }

    /**
     * @dev Override required by Solidity for multiple inheritance
     */
    function _update(address from, address to, uint256 value)
        internal
        override(ERC20, ERC20Pausable)
    {
        super._update(from, to, value);
    }
}
