// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/security/ReentrancyGuard.sol";

/// @title EuroBridgeAudit - Compliant Payment Contract
/// @notice Handles B2B payments with KYC whitelist, Travel Rule compliance, and audit logging
contract EuroBridgeAudit is ReentrancyGuard {
    // Custom errors for gas efficiency
    error NotAuthorized();
    error NotWhitelisted();
    error InvalidAmount();
    error ZeroInvoice();
    error ZeroAmount();

    // Role-based access control
    address private _owner;
    address public complianceOfficer;

    modifier onlyOwner() {
        if (msg.sender != _owner) revert NotAuthorized();
        _;
    }

    modifier onlyComplianceOfficer() {
        if (msg.sender != complianceOfficer && msg.sender != _owner) revert NotAuthorized();
        _;
    }

    // KYC whitelist mapping
    mapping(address => bool) public whitelistedEntities;

    // Travel Rule hash tracking to prevent replay attacks
    mapping(bytes32 => bool) public recordedTravelRuleHashes;

    // Events for off-chain indexing
    event PaymentAudited(
        address indexed sender,
        address indexed recipient,
        bytes32 indexed travelRuleHash,
        string indexed invoiceId,
        uint256 amount
    );

    constructor(address _complianceOfficer) {
        _owner = msg.sender;
        complianceOfficer = _complianceOfficer;
    }

    /// @dev Owner can transfer ownership to complianceOfficer or another address
    function transferOwnership(address newOwner) external onlyOwner {
        require(newOwner != address(0), "Zero address");
        _owner = newOwner;
    }

    /// @notice Execute a compliant payment with Travel Rule compliance
    /// @param recipient Payable address to receive funds
    /// @param travelRuleHash SHA-256 hash of off-chain Travel Rule JSON payload
    /// @param invoiceId Unique invoice identifier
    function executeCompliantPayment(
        address payable recipient,
        bytes32 travelRuleHash,
        string calldata invoiceId
    ) external payable onlyComplianceOfficer nonReentrant {
        // Validate inputs
        require(recipient != address(0), "Zero recipient");
        require(bytesToString(travelRuleHash) != "", "Zero travelRuleHash");
        require(bytesToString(invoiceId) != "", "Zero invoiceId");
        require(msg.value > 0, "Zero amount");

        // Check KYC whitelist
        if (!whitelistedEntities[recipient]) {
            revert NotWhitelisted();
        }

        // Check for duplicate/replay attacks
        if (recordedTravelRuleHashes[travelRuleHash]) {
            revert NotAuthorized(); // Or specific error if desired
        }

        // Record the hash to prevent replay
        recordedTravelRuleHashes[travelRuleHash] = true;

        // Effects: transfer funds (Checks-Effects-Interactions pattern)
        (bool success,) = recipient.call{value: msg.value}("");
        require(success, "Transfer failed");

        // Interactions: emit event
        emit PaymentAudited(msg.sender, recipient, travelRuleHash, invoiceId, msg.value);
    }

    /// @dev Helper to convert bytes32 to string (for debugging)
    function bytesToString(bytes32 data) public pure returns (string memory) {
        return string(abi.encodePacked(data));
    }

    /// @dev Owner can update the compliance officer
    function setComplianceOfficer(address newOfficer) external onlyOwner {
        require(newOfficer != address(0), "Zero address");
        complianceOfficer = newOfficer;
    }

    /// @dev Add an entity to the KYC whitelist
    function addToWhitelist(address entity) external onlyOwner {
        whitelistedEntities[entity] = true;
    }

    /// @dev Remove an entity from the KYC whitelist
    function removeFromWhitelist(address entity) external onlyOwner {
        whitelistedEntities[entity] = false;
    }

    /// @dev View the contract owner
    function owner() external view returns (address) {
        return _owner;
    }
}