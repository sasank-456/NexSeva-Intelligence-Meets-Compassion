// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title KarmaDAO
 * @dev Mock contract for SevakOS community governance and funding.
 * Integrates ERC-5484 principles for Soulbound Tokens.
 */
contract KarmaDAO {
    
    struct Proposal {
        uint256 id;
        string title;
        string ward;
        uint256 amountRequested;
        uint256 votesFor;
        uint256 votesAgainst;
        bool executed;
    }

    mapping(uint256 => Proposal) public proposals;
    mapping(address => uint256) public karmaPoints;
    mapping(address => bool) public hasSBT;
    
    uint256 public nextProposalId = 1;
    uint256 public treasuryBalance;
    
    event ProposalCreated(uint256 indexed id, string title, string ward, uint256 amount);
    event Voted(uint256 indexed proposalId, address indexed voter, bool support);
    event Disbursed(uint256 indexed proposalId, uint256 amount);
    event SBTMinted(address indexed volunteer);

    function createProposal(string memory title, string memory ward, uint256 amount) public {
        proposals[nextProposalId] = Proposal(nextProposalId, title, ward, amount, 0, 0, false);
        emit ProposalCreated(nextProposalId, title, ward, amount);
        nextProposalId++;
    }

    function vote(uint256 proposalId, bool support) public {
        // Normally, checking voting power/SBT here.
        if (support) {
            proposals[proposalId].votesFor++;
        } else {
            proposals[proposalId].votesAgainst++;
        }
        emit Voted(proposalId, msg.sender, support);
    }
    
    function executeProposal(uint256 proposalId) public {
        Proposal storage p = proposals[proposalId];
        require(!p.executed, "Already executed");
        require(p.votesFor > p.votesAgainst, "Proposal rejected");
        
        p.executed = true;
        // Logic to send funds...
        emit Disbursed(proposalId, p.amountRequested);
    }

    function mintSBT(address volunteer) public {
        require(!hasSBT[volunteer], "SBT already possessed");
        hasSBT[volunteer] = true;
        karmaPoints[volunteer] += 100; // Mint bonus
        emit SBTMinted(volunteer);
    }
    
    function addFunds() public payable {
        treasuryBalance += msg.value;
    }
}
