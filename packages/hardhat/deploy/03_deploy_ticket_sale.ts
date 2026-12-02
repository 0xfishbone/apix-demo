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

  // One ticket costs 0.5 HBAR. On Hedera, msg.value is in tinybars (8 decimals),
  // so price in tinybars: 0.5 HBAR = 0.5 * 1e8 tinybars.
  const TINYBARS_PER_HBAR = 100_000_000n;
  await ticketSale.setTicketPrice((TINYBARS_PER_HBAR * 5n) / 10n);
  console.log("TicketSale priced at 0.5 HBAR (50,000,000 tinybars)");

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
