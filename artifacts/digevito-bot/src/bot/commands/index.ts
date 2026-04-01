import type { SlashCommandBuilder, ChatInputCommandInteraction } from "discord.js";
import * as digevitoStats from "./digevitoStats.js";
import * as topProblemas from "./topProblemas.js";
import * as marcarFalso from "./marcarFalso.js";
import * as revisarCasos from "./revisarCasos.js";
import * as borrarCaso from "./borrarCaso.js";

interface Command {
  data: SlashCommandBuilder;
  execute: (interaction: ChatInputCommandInteraction) => Promise<void>;
}

export const commands = new Map<string, Command>([
  [digevitoStats.data.name, digevitoStats as Command],
  [topProblemas.data.name, topProblemas as Command],
  [marcarFalso.data.name, marcarFalso as Command],
  [revisarCasos.data.name, revisarCasos as Command],
  [borrarCaso.data.name, borrarCaso as Command],
]);

export const commandsArray = [
  digevitoStats.data.toJSON(),
  topProblemas.data.toJSON(),
  marcarFalso.data.toJSON(),
  revisarCasos.data.toJSON(),
  borrarCaso.data.toJSON(),
];
