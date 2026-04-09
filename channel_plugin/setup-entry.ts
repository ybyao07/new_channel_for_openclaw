import { defineSetupPluginEntry } from "openclaw/plugin-sdk/core";
import { demoChatSetupPlugin } from "./src/channel.js";

export { demoChatSetupPlugin };

export default defineSetupPluginEntry(demoChatSetupPlugin);
