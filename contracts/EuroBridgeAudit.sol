// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/// @title EuroBridgeAudit
/// @notice Lab contract: a payment goes through only if the recipient is on the KYC whitelist and the
///         Travel Rule payload hash has not been used before. Demo only, not audited.
/// @dev Requires OpenZeppelin Contracts 5.x (ReentrancyGuard lives in utils/).
contract EuroBridgeAudit is Ownable, ReentrancyGuard {
    error NotAuthorized();
    error NotWhitelisted();
    error ZeroAddress();
    error ZeroAmount();
    error EmptyTravelRuleHash();
    error EmptyInvoice();
    error DuplicateTravelRule();
    error TransferFailed();

    address public complianceOfficer;
    mapping(address => bool) public whitelistedEntities;
    mapping(bytes32 => bool) public recordedTravelRuleHashes;

    // Solidity allows at most 3 indexed parameters; invoiceId stays non-indexed so it can be read from the log.
    event PaymentAudited(
        address indexed sender,
        address indexed recipient,
        bytes32 indexed travelRuleHash,
        string invoiceId,
        uint256 amount
    );
    event WhitelistUpdated(address indexed entity, bool allowed);
    event ComplianceOfficerUpdated(address indexed officer);

    constructor(address officer) Ownable(msg.sender) {
        if (officer == address(0)) revert ZeroAddress();
        complianceOfficer = officer;
        emit ComplianceOfficerUpdated(officer);
    }

    modifier onlyComplianceOfficer() {
        if (msg.sender != complianceOfficer && msg.sender != owner()) revert NotAuthorized();
        _;
    }

    function executeCompliantPayment(
        address payable recipient,
        bytes32 travelRuleHash,
        string calldata invoiceId
    ) external payable onlyComplianceOfficer nonReentrant {
        if (recipient == address(0)) revert ZeroAddress();
        if (travelRuleHash == bytes32(0)) revert EmptyTravelRuleHash();
        if (bytes(invoiceId).length == 0) revert EmptyInvoice();
        if (msg.value == 0) revert ZeroAmount();
        if (!whitelistedEntities[recipient]) revert NotWhitelisted();
        if (recordedTravelRuleHashes[travelRuleHash]) revert DuplicateTravelRule();

        // Effects before the external call (checks-effects-interactions).
        recordedTravelRuleHashes[travelRuleHash] = true;
        emit PaymentAudited(msg.sender, recipient, travelRuleHash, invoiceId, msg.value);

        (bool ok, ) = recipient.call{value: msg.value}("");
        if (!ok) revert TransferFailed();
    }

    function addToWhitelist(address entity) external onlyOwner {
        whitelistedEntities[entity] = true;
        emit WhitelistUpdated(entity, true);
    }

    function removeFromWhitelist(address entity) external onlyOwner {
        whitelistedEntities[entity] = false;
        emit WhitelistUpdated(entity, false);
    }

    function setComplianceOfficer(address officer) external onlyOwner {
        if (officer == address(0)) revert ZeroAddress();
        complianceOfficer = officer;
        emit ComplianceOfficerUpdated(officer);
    }
}
