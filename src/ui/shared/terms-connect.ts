// The start screen's words (ui/ConnectScreen.tsx): plain in both voices, as a
// first visit reads them. A way of connecting is named for the cable or radio
// it uses, not for the browser's own name for it.

export const CONNECT_TERMS = {
  "connect.badge": { technical: "for RMK keyboards", friendly: "for RMK keyboards" },
  "connect.videos": { technical: "How-to videos (opens in a new tab)", friendly: "How-to videos (opens in a new tab)" },
  "connect.new": { technical: "New layout", friendly: "New layout" },
  "connect.newHint": { technical: "Pick a sample. Nothing to plug in.", friendly: "Pick a sample. Nothing to plug in." },
  "connect.unreachable": { technical: "This browser cannot reach a keyboard. Open it in Chrome or Edge on a computer.", friendly: "This browser cannot reach a keyboard. Open it in Chrome or Edge on a computer." },
  "connect.keyboard": { technical: "Connect keyboard", friendly: "Connect keyboard" },
  "connect.usbHint": { technical: "USB cable. Needs RMK Rynk firmware.", friendly: "USB cable. Needs RMK Rynk firmware." },
  "connect.bluetoothHint": { technical: "Turn your keyboard on, then pick it over Bluetooth.", friendly: "Turn your keyboard on, then pick it over Bluetooth." },
  "connect.more": { technical: "More ways to connect", friendly: "More ways to connect" },
  "connect.usb": { technical: "USB cable", friendly: "USB cable" },
  "connect.usbOther": { technical: "USB cable, standard RMK", friendly: "USB cable, other keyboards" },
  "connect.usbOtherHint": { technical: "For keyboards running standard RMK firmware.", friendly: "Try this if the first way does not find your keyboard." },
  "connect.keyboardOlder": {
    technical: "This keyboard's firmware speaks Rynk {keyboard}, older than the {app} GLIDE speaks. Update the keyboard's firmware to one with Rynk {app}, then connect again.",
    friendly: "This keyboard's firmware is older than GLIDE works with. Update the keyboard's firmware, then connect again.",
  },
  "connect.appOlder": {
    technical: "This keyboard's firmware speaks Rynk {keyboard}, newer than the {app} GLIDE speaks. Update GLIDE (in a browser, reload this page), then connect again.",
    friendly: "This keyboard's firmware is newer than this GLIDE. Update GLIDE (in a browser, reload this page), then connect again.",
  },
  "connect.unreadableKey": {
    technical: "The keymap could not be read: a key in it is of a kind GLIDE does not know, most likely a sticky key of standard RMK's. Nothing on the keyboard was changed. Take the sticky keys out of its keymap, then connect again.",
    friendly: "This keyboard has a kind of key GLIDE cannot read, most likely a sticky key. Nothing on your keyboard was changed. Take the sticky keys off it in the app you made them with, then connect again.",
  },
  "connect.credit": {
    technical: "A collaboration between Moosy Research and colonelpanic8",
    friendly: "A collaboration between Moosy Research and colonelpanic8",
  },
  "connect.bluetooth": { technical: "Bluetooth", friendly: "Bluetooth" },
} as const;
