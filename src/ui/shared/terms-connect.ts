// The start screen's words (ui/ConnectScreen.tsx): plain in both voices, as a
// first visit reads them. A way of connecting is named for the cable or radio
// it uses, not for the browser's own name for it.

export const CONNECT_TERMS = {
  "connect.subtitle": { technical: "Set up your keyboard", friendly: "Set up your keyboard" },
  "connect.try": { technical: "Try without a keyboard", friendly: "Try without a keyboard" },
  "connect.exampleName": { technical: "Example layout", friendly: "Example layout" },
  "connect.keyboard": { technical: "Connect keyboard", friendly: "Connect keyboard" },
  "connect.usbHint": { technical: "Plug in the USB cable, then pick your keyboard.", friendly: "Plug in the USB cable, then pick your keyboard." },
  "connect.bluetoothHint": { technical: "Turn your keyboard on, then pick it over Bluetooth.", friendly: "Turn your keyboard on, then pick it over Bluetooth." },
  "connect.more": { technical: "More ways to connect", friendly: "More ways to connect" },
  "connect.usb": { technical: "USB cable", friendly: "USB cable" },
  "connect.usbOther": { technical: "USB cable, standard RMK", friendly: "USB cable, other keyboards" },
  "connect.usbOtherHint": { technical: "For keyboards running standard RMK firmware.", friendly: "Try this if the first way does not find your keyboard." },
  "connect.bluetooth": { technical: "Bluetooth", friendly: "Bluetooth" },
} as const;
