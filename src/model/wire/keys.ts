// What a key can do: the actions, the keys and the modifiers they name.
// Ours, not generated: see model/wire.ts.

/** A KeyAction is the action at a keyboard position, stored in keymap. */
export type KeyAction =
  | "No" | "Transparent" | { Single: Action } | { Tap: Action } | { TapHold: [Action, Action, number] }
  | { Morse: number } | { LayerModTap: [number, ModifierKey, HidKeyCode] }
  // Not the firmware's: a key this app does not know, on standard RMK, as the
  // client read it, so that it is written back as it was (session/link-keys.ts).
  | { Unknown: [number, ModifierKey, HidKeyCode] };

/** A single basic action that a keyboard can execute. */
export type Action =
  | "No" | { Key: KeyCode } | { Modifier: ModifierCombination }
  | { KeyWithModifier: [HidKeyCode, ModifierCombination] } | { LayerOn: number }
  | { LayerOnWithModifier: [number, ModifierCombination] } | { LayerOff: number } | { LayerToggle: number }
  | { DefaultLayer: number } | { LayerToggleOnly: number } | "TriLayerLower" | "TriLayerUpper"
  | { TriggerMacro: number } | { OneShotLayer: number } | { OneShotModifier: ModifierCombination }
  | { OneShotKey: HidKeyCode } | { Light: LightAction } | { KeyboardControl: KeyboardAction }
  | { Special: SpecialKey } | { User: number } | { PersistentDefaultLayer: number } | { Unicode: number }
  | { Steno: StenoKey };

/** A single steno key, identified by its position (0..=63) in the canonical Plover HID key chart. */
export type StenoKey =
  | "S1" | "T" | "K" | "P" | "W" | "H" | "R" | "A" | "O" | "STAR1" | "RE" | "RU" | "RF" | "RR" | "RP" | "RB"
  | "RL" | "RG" | "RT" | "RS" | "RD" | "RZ" | "NUM1" | "S2" | "STAR2" | "STAR3" | "STAR4" | "NUM2" | "NUM3"
  | "NUM4" | "NUM5" | "NUM6" | "NUM7" | "NUM8" | "NUM9" | "NUMA" | "NUMB" | "NUMC" | "X1" | "X2" | "X3" | "X4"
  | "X5" | "X6" | "X7" | "X8" | "X9" | "X10" | "X11" | "X12" | "X13" | "X14" | "X15" | "X16" | "X17" | "X18"
  | "X19" | "X20" | "X21" | "X22" | "X23" | "X24" | "X25" | "X26";

/** Action for a rotary encoder position, stored in the encoder map. */
export interface EncoderAction {
  /** Action triggered when the encoder is rotated clockwise. */
  clockwise: KeyAction;
  /** Action triggered when the encoder is rotated counter-clockwise. */
  counter_clockwise: KeyAction;
}

/** Actions for controlling lights. */
export type LightAction =
  | "BacklightOn" | "BacklightOff" | "BacklightToggle" | "BacklightDown" | "BacklightUp" | "BacklightStep"
  | "BacklightToggleBreathing" | "RgbTog" | "RgbModeForward" | "RgbModeReverse" | "RgbHui" | "RgbHud" | "RgbSai"
  | "RgbSad" | "RgbVai" | "RgbVad" | "RgbSpi" | "RgbSpd" | "RgbModePlain" | "RgbModeBreathe" | "RgbModeRainbow"
  | "RgbModeSwirl" | "RgbModeSnake" | "RgbModeKnight" | "RgbModeXmas" | "RgbModeGradient" | "RgbModeRgbtest"
  | "RgbModeTwinkle" | "OutputModeCycle";

/** Actions for controlling the keyboard or changing the keyboard's state, for example, enable/disable a particular function */
export type KeyboardAction =
  | "Bootloader" | "Reboot" | "ClearEeprom" | "ComboOn" | "ComboOff" | "ComboToggle" | "CapsWordToggle"
  | "OutputUsb" | "OutputBluetooth" | "UnicodeModeCycle" | "MaintenanceModeToggle" | "CtrlGuiSwapToggle";

/** Key codes which are not in the HID spec, but still commonly used */
export type SpecialKey = "GraveEscape" | "Repeat";

/** Keys in `Generic Desktop Page`, generally used for system control Ref: <https://www.usb.org/sites/default/files/documents/hut1_12v2.pdf#page=26> */
export type SystemControlKey = "No" | "PowerDown" | "Sleep" | "WakeUp" | "Restart";

/** Keys in consumer page Ref: <https://www.usb.org/sites/default/files/documents/hut1_12v2.pdf#page=75> */
export type ConsumerKey =
  | "No" | "SnapShot" | "BrightnessUp" | "BrightnessDown" | "Play" | "Pause" | "Record" | "FastForward"
  | "Rewind" | "NextTrack" | "PrevTrack" | "StopPlay" | "Eject" | "RandomPlay" | "Repeat" | "StopEject"
  | "PlayPause" | "Mute" | "VolumeIncrement" | "VolumeDecrement" | "Reserved" | "Email" | "Calculator"
  | "LocalBrowser" | "Lock" | "ControlPanel" | "Assistant" | "New" | "Open" | "Close" | "Exit" | "Maximize"
  | "Minimize" | "Save" | "Print" | "Properties" | "Undo" | "Copy" | "Cut" | "Paste" | "SelectAll" | "Find"
  | "Search" | "Home" | "Back" | "Forward" | "Stop" | "Refresh" | "Bookmarks" | "NextKeyboardLayoutSelect"
  | "DesktopShowAllWindows" | "AcSoftKeyLeft" | "Redo" | "BrightnessMinimum" | "BrightnessMaximum"
  | "BrightnessAuto";

/** One USB HID modifier key. */
export type ModifierKey = "LCtrl" | "LShift" | "LAlt" | "LGui" | "RCtrl" | "RShift" | "RAlt" | "RGui";

export type HidKeyCode =
  | "No" | "ErrorRollover" | "PostFail" | "ErrorUndefined" | "A" | "B" | "C" | "D" | "E" | "F" | "G" | "H" | "I"
  | "J" | "K" | "L" | "M" | "N" | "O" | "P" | "Q" | "R" | "S" | "T" | "U" | "V" | "W" | "X" | "Y" | "Z" | "Kc1"
  | "Kc2" | "Kc3" | "Kc4" | "Kc5" | "Kc6" | "Kc7" | "Kc8" | "Kc9" | "Kc0" | "Enter" | "Escape" | "Backspace"
  | "Tab" | "Space" | "Minus" | "Equal" | "LeftBracket" | "RightBracket" | "Backslash" | "NonusHash"
  | "Semicolon" | "Quote" | "Grave" | "Comma" | "Dot" | "Slash" | "CapsLock" | "F1" | "F2" | "F3" | "F4" | "F5"
  | "F6" | "F7" | "F8" | "F9" | "F10" | "F11" | "F12" | "PrintScreen" | "ScrollLock" | "Pause" | "Insert"
  | "Home" | "PageUp" | "Delete" | "End" | "PageDown" | "Right" | "Left" | "Down" | "Up" | "NumLock" | "KpSlash"
  | "KpAsterisk" | "KpMinus" | "KpPlus" | "KpEnter" | "Kp1" | "Kp2" | "Kp3" | "Kp4" | "Kp5" | "Kp6" | "Kp7"
  | "Kp8" | "Kp9" | "Kp0" | "KpDot" | "NonusBackslash" | "Application" | "KbPower" | "KpEqual" | "F13" | "F14"
  | "F15" | "F16" | "F17" | "F18" | "F19" | "F20" | "F21" | "F22" | "F23" | "F24" | "Execute" | "Help" | "Menu"
  | "Select" | "Stop" | "Again" | "Undo" | "Cut" | "Copy" | "Paste" | "Find" | "KbMute" | "KbVolumeUp"
  | "KbVolumeDown" | "LockingCapsLock" | "LockingNumLock" | "LockingScrollLock" | "KpComma" | "KpEqualAs400"
  | "International1" | "International2" | "International3" | "International4" | "International5"
  | "International6" | "International7" | "International8" | "International9" | "Language1" | "Language2"
  | "Language3" | "Language4" | "Language5" | "Language6" | "Language7" | "Language8" | "Language9"
  | "AlternateErase" | "SystemRequest" | "Cancel" | "Clear" | "Prior" | "Return" | "Separator" | "Out" | "Oper"
  | "ClearAgain" | "Crsel" | "Exsel" | "SystemPower" | "SystemSleep" | "SystemWake" | "AudioMute" | "AudioVolUp"
  | "AudioVolDown" | "MediaNextTrack" | "MediaPrevTrack" | "MediaStop" | "MediaPlayPause" | "MediaSelect"
  | "MediaEject" | "Mail" | "Calculator" | "MyComputer" | "WwwSearch" | "WwwHome" | "WwwBack" | "WwwForward"
  | "WwwStop" | "WwwRefresh" | "WwwFavorites" | "MediaFastForward" | "MediaRewind" | "BrightnessUp"
  | "BrightnessDown" | "ControlPanel" | "Assistant" | "MissionControl" | "Launchpad" | "MouseUp" | "MouseDown"
  | "MouseLeft" | "MouseRight" | "MouseBtn1" | "MouseBtn2" | "MouseBtn3" | "MouseBtn4" | "MouseBtn5"
  | "MouseBtn6" | "MouseBtn7" | "MouseBtn8" | "MouseWheelUp" | "MouseWheelDown" | "MouseWheelLeft"
  | "MouseWheelRight" | "MouseAccel0" | "MouseAccel1" | "MouseAccel2" | "LCtrl" | "LShift" | "LAlt" | "LGui"
  | "RCtrl" | "RShift" | "RAlt" | "RGui" | "AcRedo" | "SnapShot" | "MediaPlay" | "MediaPause" | "MediaRandomPlay"
  | "MediaRepeat" | "MediaStopEject" | "ScreenLock" | "AcNew" | "AcOpen" | "AcClose" | "AcExit" | "AcSave"
  | "AcPrint" | "AcProperties" | "AcUndo" | "AcCopy" | "AcCut" | "AcPaste" | "AcFind"
  | "NextKeyboardLayoutSelect" | "BrightnessMinimum" | "BrightnessMaximum" | "BrightnessAuto";

export type KeyCode = { Hid: HidKeyCode } | { Consumer: ConsumerKey } | { SystemControl: SystemControlKey };

export type LedIndicator = { num_lock: boolean; caps_lock: boolean; scroll_lock: boolean; compose: boolean; kana: boolean; };

export type ModifierCombination = {
  left_ctrl: boolean;
  left_shift: boolean;
  left_alt: boolean;
  left_gui: boolean;
  right_ctrl: boolean;
  right_shift: boolean;
  right_alt: boolean;
  right_gui: boolean;
};

export type MouseButtons = {
  button1: boolean;
  button2: boolean;
  button3: boolean;
  button4: boolean;
  button5: boolean;
  button6: boolean;
  button7: boolean;
  button8: boolean;
};
