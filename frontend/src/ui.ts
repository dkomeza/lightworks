import type { Command } from "@shared/types";

class UI {
  private commandsContainer: HTMLElement | null;
  constructor() {
    this.commandsContainer = document.getElementById("commands");
    if (!this.commandsContainer) {
      console.error("Commands container not found.");
    }
  }

  public setCommands(commands: Command[]) {
    if (!this.commandsContainer) {
      console.error("Commands container not found.");
      return;
    }

    this.commandsContainer.innerHTML = ""; // Clear previous commands

    commands.forEach((command, i) => {
      if (i > 4) return; // Limit to the first 5 commands
      const commandElement = document.createElement("div");
      commandElement.className = "command";
      commandElement.textContent = command.type;

      this.commandsContainer!.appendChild(commandElement);
    });
  }
}

const ui = new UI();

export default ui;
