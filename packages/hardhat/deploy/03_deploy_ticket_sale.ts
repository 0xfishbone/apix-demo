import type { HardhatRuntimeEnvironment } from "hardhat/types";
import type { DeployFunction } from "hardhat-deploy/types";

import { getDeployGasPrice } from "../utils/getDeployGasPrice";

// Event tickets feature: a TicketSale contract priced in HBAR, plus a TCKT
// HTS token minted through the shared HtsTokenCreator.
const deployTicketSale: DeployFunction = async function (hre: HardhatRuntimeEnvironment) {
  const { deployer } = await hre.getNamedAccounts();
  const { deploy, get } = hre.deployments;

  const sale = await deploy("TicketSale", {
    from: deployer,
    args: [],
    log: true,
    autoMine: true,
    gasLimit: "3000000",
    gasPrice: await getDeployGasPrice(hre),
  });

  const signer = await hre.ethers.getSigner(deployer);
  const ticketSale = await hre.ethers.getContractAt("TicketSale", sale.address, signer);

  // One ticket costs 0.5 HBAR.
  await ticketSale.setTicketPrice(hre.ethers.parseEther("0.5"));
  console.log("TicketSale priced at 0.5 HBAR");

  // Mint the TCKT ticket token through the HtsTokenCreator from the starter.
  const creator = await get("HtsTokenCreator");
  const htsCreator = await hre.ethers.getContractAt("HtsTokenCreator", creator.address, signer);
  const initialSupply = hre.ethers.parseUnits("5000", 0);
  const tx = await htsCreator.createToken("Ticket", "TCKT", initialSupply, 0, { value: 100_000_000n });
  await tx.wait();
  console.log("Created TCKT ticket token via HtsTokenCreator");
};

deployTicketSale.tags = ["TicketSale"];
deployTicketSale.dependencies = ["HtsTokenCreator"];
export default deployTicketSale;
