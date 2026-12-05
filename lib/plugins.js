var config = require("../config");
var commands = [];
var registeredPatterns = new Map();

function normalizeName(value) {
  return typeof value === "string" ? value.trim().toLowerCase() : value;
}

function cmd(command, handler) {
  var commandObj = command;
  commandObj.function = handler;

  // Newer plugins use `cmdname`, older ones use `pattern`; keep both working and
  // store everything in one predictable, lower-case form so `.Ping` and `.ping`
  // cannot end up as two different commands.
  if (!commandObj.pattern && commandObj.cmdname) {
    commandObj.pattern = commandObj.cmdname;
  }
  commandObj.pattern = normalizeName(commandObj.pattern);
  commandObj.cmdname = commandObj.pattern;

  var aliases = Array.isArray(commandObj.alias)
    ? commandObj.alias
    : commandObj.alias
      ? [commandObj.alias]
      : [];
  commandObj.alias = [...new Set(
    aliases
      .map(normalizeName)
      .filter(function (alias) { return alias && alias !== commandObj.pattern; })
  )];

  if (!commandObj.dontAddCommandList) {
    commandObj.dontAddCommandList = false;
  }
  if (!commandObj.desc) {
    commandObj.desc = commandObj.info ? commandObj.info : "";
  }
  if (!commandObj.fromMe) {
    commandObj.fromMe = false;
  }
  if (!commandObj.category) {
    commandObj.category = commandObj.type ? commandObj.type : "misc";
  }
  commandObj.info = commandObj.desc;
  commandObj.type = commandObj.category;
  if (!commandObj.use) {
    commandObj.use = "";
  }
  if (!commandObj.filename) {
    commandObj.filename = "Not Provided";
  }

  // Surface conflicting definitions (the first one wins at dispatch time)
  // instead of letting a command silently disappear.
  if (commandObj.pattern) {
    var existing = registeredPatterns.get(commandObj.pattern);
    if (existing && existing.filename !== commandObj.filename) {
      try {
        process.stderr.write(
          "[plugins] duplicate command '" + commandObj.pattern + "' in " +
          commandObj.filename + " (already defined in " + existing.filename + ")\n"
        );
      } catch (e) {}
    } else if (!existing) {
      registeredPatterns.set(commandObj.pattern, commandObj);
    }
  }

  commands.push(commandObj);
  return commandObj;
}
const Module = {
  export: cmd
};
module.exports = {
  cmd: cmd,
  AddCommand: cmd,
  Function: cmd,
  Module: Module,
  smd: cmd,
  commands: commands,
  bot: cmd
};
