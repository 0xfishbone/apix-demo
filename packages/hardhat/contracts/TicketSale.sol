// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

/// Sells event tickets for HBAR. The price is set by the deploy script.
contract TicketSale {
    address public owner;
    uint256 public ticketPrice;
    mapping(address => uint256) public ticketsOf;
    uint256 public ticketsSold;

    event TicketPurchased(address indexed buyer, uint256 amount);

    constructor() {
        owner = msg.sender;
    }

    /// Set the ticket price. Called once from the deploy script.
    function setTicketPrice(uint256 _price) external {
        ticketPrice = _price;
    }

    /// Buy one ticket by paying exactly the ticket price in HBAR.
    function buyTicket() external payable {
        require(msg.value == ticketPrice, "TicketSale: wrong payment");
        ticketsOf[msg.sender] += 1;
        ticketsSold += 1;
        emit TicketPurchased(msg.sender, 1);
    }

    /// Owner withdraws collected HBAR.
    function withdraw() external {
        require(msg.sender == owner, "TicketSale: not owner");
        payable(owner).transfer(address(this).balance);
    }
}
