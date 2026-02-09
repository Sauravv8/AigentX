// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/utils/Pausable.sol";

/**
 * @title Escrow
 * @dev Secure escrow contract for AI agent service payments
 * - ReentrancyGuard for security
 * - Timeout-based refund logic
 * - Role-based access control
 * - Gas-optimized struct packing
 */
contract Escrow is ReentrancyGuard, AccessControl, Pausable {
    using SafeERC20 for IERC20;

    bytes32 public constant ADMIN_ROLE = keccak256("ADMIN_ROLE");

    IERC20 public immutable paymentToken;

    // Dispute auto-resolution timeout (7 days)
    uint256 public constant DISPUTE_TIMEOUT = 7 days;

    enum OrderStatus {
        Created,
        Locked,
        Completed,
        Refunded,
        Disputed
    }

    // Gas-optimized struct packing
    struct Order {
        address client;           // 20 bytes - slot 1
        uint96 amount;            // 12 bytes - slot 1 (max ~79B tokens with 18 decimals)
        address serviceProvider;  // 20 bytes - slot 2
        uint48 createdAt;         // 6 bytes  - slot 2 (sufficient until year 10,000+)
        uint48 timeout;           // 6 bytes  - slot 2 (max ~8,900 years)
        OrderStatus status;       // 1 byte   - slot 3
        uint48 disputedAt;        // 6 bytes  - slot 3 (for dispute timeout)
        string ipfsHash;          // dynamic  - slot 4+
    }

    mapping(uint256 => Order) public orders;
    uint256 public orderCount;

    // Events
    event OrderCreated(
        uint256 indexed orderId,
        address indexed client,
        address indexed serviceProvider,
        uint256 amount,
        uint256 timeout
    );
    event PaymentLocked(uint256 indexed orderId, uint256 amount);
    event PaymentReleased(uint256 indexed orderId, address indexed serviceProvider, uint256 amount);
    event PaymentRefunded(uint256 indexed orderId, address indexed client, uint256 amount);
    event OrderDisputed(uint256 indexed orderId);
    event DisputeAutoResolved(uint256 indexed orderId, bool releasedToProvider);
    event ResultSubmitted(uint256 indexed orderId, string ipfsHash);

    constructor(address _paymentToken, address admin) {
        require(_paymentToken != address(0), "Invalid token address");
        require(admin != address(0), "Invalid admin address");

        paymentToken = IERC20(_paymentToken);
        _grantRole(DEFAULT_ADMIN_ROLE, admin);
        _grantRole(ADMIN_ROLE, admin);
    }

    /**
     * @dev Validate IPFS CID format (basic check for Qm... or bafy... prefixes)
     * @param ipfsHash The IPFS hash to validate
     */
    function _validateIPFSHash(string calldata ipfsHash) internal pure returns (bool) {
        bytes memory hashBytes = bytes(ipfsHash);
        if (hashBytes.length < 46) return false;
        
        // Check for CIDv0 (Qm...) or CIDv1 (bafy...)
        if (hashBytes[0] == 'Q' && hashBytes[1] == 'm') return true;
        if (hashBytes.length >= 4 && 
            hashBytes[0] == 'b' && 
            hashBytes[1] == 'a' && 
            hashBytes[2] == 'f' && 
            hashBytes[3] == 'y') return true;
        
        return false;
    }

    /**
     * @dev Create a new escrow order
     * @param serviceProvider Address of the AI agent providing service
     * @param amount Payment amount in tokens
     * @param timeout Duration in seconds before refund is allowed
     */
    function createOrder(
        address serviceProvider,
        uint256 amount,
        uint256 timeout
    ) external whenNotPaused returns (uint256) {
        require(serviceProvider != address(0), "Invalid service provider");
        require(serviceProvider != msg.sender, "Cannot order from yourself");
        require(amount > 0, "Amount must be greater than 0");
        require(amount <= type(uint96).max, "Amount exceeds maximum");
        require(timeout >= 1 hours, "Timeout must be at least 1 hour");
        require(timeout <= 30 days, "Timeout cannot exceed 30 days");

        uint256 orderId = orderCount++;

        orders[orderId] = Order({
            client: msg.sender,
            amount: uint96(amount),
            serviceProvider: serviceProvider,
            createdAt: uint48(block.timestamp),
            timeout: uint48(timeout),
            status: OrderStatus.Created,
            disputedAt: 0,
            ipfsHash: ""
        });

        emit OrderCreated(orderId, msg.sender, serviceProvider, amount, timeout);

        return orderId;
    }

    /**
     * @dev Lock payment for an order (transfers tokens to escrow)
     * @param orderId ID of the order
     */
    function lockPayment(uint256 orderId) external nonReentrant whenNotPaused {
        Order storage order = orders[orderId];

        require(order.client == msg.sender, "Only client can lock payment");
        require(order.status == OrderStatus.Created, "Order not in created state");

        order.status = OrderStatus.Locked;

        paymentToken.safeTransferFrom(msg.sender, address(this), order.amount);

        emit PaymentLocked(orderId, order.amount);
    }

    /**
     * @dev Submit result and release payment to service provider
     * @param orderId ID of the order
     * @param ipfsHash IPFS hash of the result (must be valid CID format)
     */
    function releasePayment(uint256 orderId, string calldata ipfsHash)
        external
        nonReentrant
        whenNotPaused
    {
        Order storage order = orders[orderId];

        require(
            order.client == msg.sender || hasRole(ADMIN_ROLE, msg.sender),
            "Only client or admin can release"
        );
        require(order.status == OrderStatus.Locked, "Order not locked");
        require(_validateIPFSHash(ipfsHash), "Invalid IPFS CID format");

        order.status = OrderStatus.Completed;
        order.ipfsHash = ipfsHash;

        uint256 amount = order.amount;
        paymentToken.safeTransfer(order.serviceProvider, amount);

        emit ResultSubmitted(orderId, ipfsHash);
        emit PaymentReleased(orderId, order.serviceProvider, amount);
    }

    /**
     * @dev Refund payment to client after timeout
     * @param orderId ID of the order
     */
    function refundPayment(uint256 orderId) external nonReentrant whenNotPaused {
        Order storage order = orders[orderId];

        require(
            order.client == msg.sender || hasRole(ADMIN_ROLE, msg.sender),
            "Only client or admin can refund"
        );
        require(order.status == OrderStatus.Locked, "Order not locked");
        require(
            block.timestamp >= order.createdAt + order.timeout,
            "Timeout not reached"
        );

        order.status = OrderStatus.Refunded;

        uint256 amount = order.amount;
        paymentToken.safeTransfer(order.client, amount);

        emit PaymentRefunded(orderId, order.client, amount);
    }

    /**
     * @dev Mark order as disputed (admin intervention required)
     * @param orderId ID of the order
     */
    function disputeOrder(uint256 orderId) external {
        Order storage order = orders[orderId];

        require(
            order.client == msg.sender || order.serviceProvider == msg.sender,
            "Only parties can dispute"
        );
        require(order.status == OrderStatus.Locked, "Order not locked");

        order.status = OrderStatus.Disputed;
        order.disputedAt = uint48(block.timestamp);

        emit OrderDisputed(orderId);
    }

    /**
     * @dev Admin resolution for disputed orders
     * @param orderId ID of the order
     * @param releaseToProvider True to release to provider, false to refund client
     */
    function resolveDispute(uint256 orderId, bool releaseToProvider)
        external
        onlyRole(ADMIN_ROLE)
        nonReentrant
    {
        Order storage order = orders[orderId];

        require(order.status == OrderStatus.Disputed, "Order not disputed");

        uint256 amount = order.amount;

        if (releaseToProvider) {
            order.status = OrderStatus.Completed;
            paymentToken.safeTransfer(order.serviceProvider, amount);
            emit PaymentReleased(orderId, order.serviceProvider, amount);
        } else {
            order.status = OrderStatus.Refunded;
            paymentToken.safeTransfer(order.client, amount);
            emit PaymentRefunded(orderId, order.client, amount);
        }
    }

    /**
     * @dev Auto-resolve dispute after timeout (refunds to client by default)
     * @param orderId ID of the order
     */
    function autoResolveDispute(uint256 orderId) external nonReentrant {
        Order storage order = orders[orderId];

        require(order.status == OrderStatus.Disputed, "Order not disputed");
        require(
            block.timestamp >= order.disputedAt + DISPUTE_TIMEOUT,
            "Dispute timeout not reached"
        );

        order.status = OrderStatus.Refunded;
        
        uint256 amount = order.amount;
        paymentToken.safeTransfer(order.client, amount);

        emit DisputeAutoResolved(orderId, false);
        emit PaymentRefunded(orderId, order.client, amount);
    }

    /**
     * @dev Get order details
     * @param orderId ID of the order
     */
    function getOrder(uint256 orderId) external view returns (Order memory) {
        return orders[orderId];
    }

    /**
     * @dev Check if dispute can be auto-resolved
     * @param orderId ID of the order
     */
    function canAutoResolve(uint256 orderId) external view returns (bool) {
        Order storage order = orders[orderId];
        return order.status == OrderStatus.Disputed && 
               block.timestamp >= order.disputedAt + DISPUTE_TIMEOUT;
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
