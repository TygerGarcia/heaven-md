const fs = require('fs-extra')
const envPath = __dirname + '/.env'
if (fs.existsSync(envPath)) {
  require('dotenv').config({ path: envPath })
  // dotenv treats every '#' inside an unquoted value as the start of a comment,
  // which silently truncates values such as a Mega SESSION_ID ("<key>#<id>").
  // Shell semantics only begin a comment at a '#' preceded by whitespace, so
  // repair any unquoted value that was cut short that way. Lets users paste a
  // SESSION_ID in .env unquoted, exactly as they would in config.js.
  try {
    const raw = fs.readFileSync(envPath, 'utf8')
    for (const line of raw.split(/\r?\n/)) {
      const m = /^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=(.*)$/.exec(line)
      if (!m) continue
      const key = m[1]
      let val = m[2].trim()
      if (!val || /^["'`]/.test(val)) continue
      val = val.replace(/\s+#.*$/, '').trim()
      if (val.includes('#') && (process.env[key] === undefined || val.startsWith(process.env[key]))) {
        process.env[key] = val
      }
    }
  } catch (e) {}
}


//═══════[Required Variables]════════\\
global.audio= "" ;  
global.video= "" ;
global.port =process.env.PORT 
global.appUrl=process.env.APP_URL || ""     // put your deploy app/bot url here, for 24/7 for (render , koyeb, glitch)
global.email = process.env.EMAIL || ""
global.location = process.env.LOCATION || ""


global.mongodb= process.env.MONGODB_URI || "false"  
global.allowJids= process.env.ALLOW_JID || "null" 
global.blockJids= process.env.BLOCK_JID || "null"
global.DATABASE_URL = process.env.DATABASE_URL || "false"

global.timezone= process.env.TZ || process.env.TIME_ZONE || "Asia/Karachi";
global.github=process.env.GITHUB || "";
global.gurl  =process.env.GURL  || "";
global.website =process.env.WEBSITE || process.env.GURL || "";
global.THUMB_IMAGE = process.env.THUMB_IMAGE || process.env.IMAGE || "https://i.ibb.co/TgwRyHR/Ephoto360-com-166de101e03cd7.jpg" || "https://i.ibb.co/bH1kbX0/a4c0b1af253197d4837ff6760d5b81c0.jpg" ; // SET LOGO FOR IMAGE 
global.caption = process.env.CAPTION || global.caption || "" // bottom caption; empty by default


global.devs = "" // Developer Contacts
global.sudo = process.env.SUDO ? process.env.SUDO.replace(/[\s+]/g, '') : "null";
global.owner= process.env.OWNER_NUMBER ? process.env.OWNER_NUMBER.replace(/[\s+]/g, '') : "";




//========================= [ BOT SETTINGS ] ======8===================\\
// Affects smd/quoted styling only. It no longer controls ads: `externalAdReply` (the WhatsApp
// Click-to-WhatsApp ad payload) has been stripped from the whole codebase, because the Messenger
// client drew its link banner over replies such as .menu and .owner, or hid them outright.
// Default 0 also stops this from rolling a random 0-5 on every restart.
global.style = process.env.STYLE || '0'
global.flush = process.env.FLUSH   || "false"; // Make it "true" if bot not responed
global.gdbye = process.env.GOODBYE || process.env.CAN_GOODBYE || "false"; 
// Parenthesised: the old version let `?:` bind looser than `||`, so `WELCOME=false` (a
// truthy string) turned WELCOME **on**. Explicit "false" now means off.
global.wlcm  = (String(process.env.WELCOME ?? process.env.CAN_WELCOME ?? "").toLowerCase() === "true" ||
                (!process.env.WELCOME && !process.env.CAN_WELCOME && Math.floor(Math.random()*3) === 1))
                ?  "true" : "false" ;  // Make it "false" for disable WELCOME 

global.warncount = process.env.WARN_COUNT || 3
global.disablepm = process.env.DISABLE_PM || "false"
global.disablegroup = process.env.DISABLE_GROUPS || "false", // disable bot in groups when public mode

global.MsgsInLog = process.env.MSGS_IN_LOG|| "false" // "true"  to see messages , "log" to show logs , "false" to hide logs messages
// Heaven-Md menu media. The direct Tenor GIF URL lets the menu show an
// animated Ultra Ego Vegeta banner without requiring an API key.
global.commandCooldownMs = Number(process.env.COMMAND_COOLDOWN_MS || process.env.COMMAND_COOLDOWN || 20000); // per-user anti-spam cooldown (ms, default 20s); admins + owner exempt
global.userImages= process.env.USER_IMAGES || "https://media2.giphy.com/media/1gVUhlXhETaRRxzeHO/giphy.mp4" // Goku Ultra Instinct; animated gifPlayback mp4 for sendUi. override with USER_IMAGES (comma list, or "text")
global.waPresence= process.env.WAPRESENCE ||  "null" ; // 'unavailable' | 'available' | 'composing' | 'recording' | 'paused'


//========================= [ AUTO READ MSGS & CMDS ] =========================\\
global.readcmds = process.env.READ_COMMAND || "false"
global.readmessage = process.env.READ_MESSAGE || "false"
global.readmessagefrom = process.env.READ_MESSAGE_FROM || "null,923xxxxxxxx";


//========================= [ AUTO SAVE & READ STATUS ] =========================\\
global.read_status = process.env.AUTO_READ_STATUS || "true"
global.save_status = process.env.AUTO_SAVE_STATUS || "false"
global.save_status_from =  process.env.SAVE_STATUS_FROM  || "null,923xxxxxxxx";
global.read_status_from =  process.env.READ_STATUS_FROM  ||  "null";

global.api_smd = "https://api.qasimdev.dpdns.org" //  || "https://api-smd-1.vercel.app" // expires
// Public WEB Innertube API key (embedded in every youtube.com page load; used
// by .play/.song's innertube-api source in plugins/downloader.smd). Override
// with YOUTUBE_API_KEY if YouTube ever rotates it.
global.youtubeApiKey = process.env.YOUTUBE_API_KEY || "AIzaSyAO_FJ2SlqU8Q4STEHLGCilw_Y9_11qcW8";
global.scan = process.env.SCAN_URL || "";

global.SESSION_ID = process.env.SESSION_ID  || ""  // PUT your SESSION_ID 
// Telegram bot token used by the .tgs sticker downloader. Create one with @BotFather,
// then set TELEGRAM_BOT_TOKEN in .env or put it inside the quotes below.
global.TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN || "";


// Keep bot command prefixes short; reject paths (e.g. Termux's PREFIX dir),
// whitespace and overly long values, falling back to ".". Keywords used by
// smd.js ("null"/"nothing"/"empty" -> no prefix, "all" -> match anywhere)
// are preserved.
function sanitizeBotPrefix(raw) {
  var fallback = ".";
  var v = String(raw == null ? "" : raw).trim();
  if (v === "") return fallback;
  var keyword = v.toLowerCase();
  if (["all", "null", "false", "nothing", "not", "empty", "none"].indexOf(keyword) !== -1) return keyword;
  if (/[\s/\\]/.test(v)) return fallback; // reject shell paths like /data/data/com.termux/files/usr
  if (v.length > 8) return fallback;
  return v;
}

module.exports = {

  menu: process.env.MENU || "", /**  Available @MENU @Schemes 1: Aztec_Md, 2: A17_Md, 3: Heaven-Md Default ---------- If Not Choose then it Randomely Pic One Of Them Each time **/

  // Command prefix. A dedicated BOT_PREFIX wins. We deliberately do NOT trust a
  // bare `PREFIX` env var blindly: Termux exports PREFIX=/data/data/com.termux/files/usr
  // in every shell, which would otherwise turn the command prefix into that path.
  HANDLERS: sanitizeBotPrefix(process.env.BOT_PREFIX || process.env.PREFIX),
  BRANCH  : process.env.BRANCH  || "main",
  VERSION : process.env.VERSION || "3.1.0-dev",
  caption : global.caption || "",
 
  author : process.env.PACK_AUTHER|| "",
  packname: process.env.PACK_NAME || "",
  botname : process.env.BOT_NAME  || "Heaven-Md",
  ownername:process.env.OWNER_NAME || "",
  // These were read as Config.MsgsInLog / Config.warncount by plugins but never exported,
  // so they were always undefined (message log could never turn on, WARN_COUNT parsed to NaN).
  MsgsInLog: global.MsgsInLog || "false",
  warncount: process.env.WARN_COUNT || 3,
  // Opt-in gate for the `>…` / `$…` eval command in plugins/_help.smd. Off unless explicitly set.
  evalCmd: process.env.EVAL_CMD || "false",


  errorChat : process.env.ERROR_CHAT || "",
  KOYEB_API : process.env.KOYEB_API  || "false",

  REMOVE_BG_KEY : process.env.REMOVE_BG_KEY  || "",
  TELEGRAM_BOT_TOKEN: global.TELEGRAM_BOT_TOKEN || "",
  OPENAI_API_KEY: process.env.OPENAI_API_KEY || "",
  HF_TOKEN: process.env.HF_TOKEN || process.env.HUGGINGFACE_TOKEN || "",
  HEROKU_API_KEY: process.env.HEROKU_API_KEY || "",
  HEROKU_APP_NAME:process.env.HEROKU_APP_NAME|| "",
  antilink_values:process.env.ANTILINK_VALUES|| "all",
  HEROKU: process.env.HEROKU_APP_NAME && process.env.HEROKU_API_KEY,


  WORKTYPE: process.env.WORKTYPE || process.env.MODE|| "public",
  LANG: ( process.env.THEME ||  "SUHAIL"  ).toUpperCase(),



};



global.ELEVENLAB_API_KEY = process.env.ELEVENLAB_API_KEY || "";
// waifu.im API key. Basic SFW browsing works unauthenticated, but a key is required for NSFW
// results and lifts the rate limit. Override with the WAIFU_IM_API_KEY env var.
global.WAIFU_IM_API_KEY = process.env.WAIFU_IM_API_KEY || "hDHzfR9NFFjbJsn6ut8ayELIsXysd7UH8OXHgmW8";
global.aitts_Voice_Id = process.env.AITTS_ID|| "37";





















global.rank = "updated"
global.isMongodb = false; 
let file = require.resolve(__filename)
fs.watchFile(file, () => { fs.unwatchFile(file);console.log(`Update'${__filename}'`);delete require.cache[file];	require(file); })
 

// ========================= [ Disables in V.1.2.8 ] ===============================\\  
  //style : process.env.STYLE || "2",  // put '1' & "2" here to check bot styles
  //readmessage:process.env.READ_MESSAGE|| "false",
  //warncount: process.env.WARN_COUNT || 3,
  //userImages:process.env.USER_IMAGES|| "text",  // SET IMAGE AND VIDEO URL FOR BOT MENUS 
  //disablepm: process.env.DISABLE_PM || "false",
  //MsgsInLog: process.env.MSGS_IN_LOG|| "false", // "true"  to see messages , "log" to open logs , "false" to hide logs messages
  //readcmds:process.env.READ_COMMANDS|| "false", 
  //alwaysonline:process.env.WAPRESENCE|| "unavailable", // 'unavailable' | 'online' | 'composing' | 'recording' | 'paused'
  //read_status: process.env.AUTO_READ_STATUS || "false",
  //save_status: process.env.AUTO_SAVE_STATUS || "false",
  //aitts_Voice_Id : process.env.AITTS_ID || "37",
  //ELEVENLAB_API_KEY: process.env.ELEVENLAB_API_KEY  || "",
