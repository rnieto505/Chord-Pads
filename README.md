# Chord Pad

An interactive web-based chord pad application that lets you assign and play chords on 10 customizable pads.

## Features

- **10 Interactive Pads**: Assign any chord to each pad and play them with a click or hold
- **Extensive Chord Library**: Support for major, minor, 7th, 9th, altered chords, and more (23+ chord types)
- **Slash Chords**: Add any bass note to create slash chords (e.g., C/E, Dm/F)
- **Sharps/Flats Toggle**: Switch between sharp and flat notation
- **Chord Search**: Type to find chords with intelligent matching
- **Constituent Notes Display**: See the notes that make up each chord directly on the pad
- **Sustained Playback**: Hold down a pad to sustain the chord
- **Rapid Clicking**: Play chords in quick succession
- **Swap Mode**: Easily swap chords between pads
- **Right-Click to Remove**: Remove individual chords with a right-click
- **Save/Load Setups**: Save named configurations and load them later
- **Session Persistence**: Your current setup persists during the browser session

## Usage

1. **Assign Chords**: Click an empty pad to open the chord selector
2. **Select Root Note**: Choose from 12 root notes (C, C#, D, etc.)
3. **Choose Chord Type**: Select from major, minor, 7th, 9th, altered chords, and more
4. **Add Bass Note** (optional): Select a bass note for slash chords
5. **Play Chords**: Click a pad to play, or hold to sustain
6. **Save Setups**: Use the sidebar to save and load named configurations

## Chord Types

- **Triads**: Major, Minor, Diminished, Augmented
- **7th Chords**: Major 7th, Minor 7th, Dominant 7th, Diminished 7th, Minor 7th Flat 5
- **Extended Chords**: 9th, Major 9th, Minor 9th, 7th Flat 9, 7th Sharp 9
- **Altered Chords**: 7th Flat 5, 7th Sharp 5, 7th Flat 5 Flat 9, 7th Sharp 5 Flat 9
- **Suspended Chords**: Sus2, Sus4, 7th Sus4
- **Add Chords**: Add9, 6th, Minor 6th, 6/9

## Keyboard Shortcuts

- **Enter**: Select first search result (in chord selector)
- **Enter**: Save setup (in sidebar save input)

## Controls

- **Left Click**: Play chord (if assigned) or open selector (if empty)
- **Hold**: Sustain chord playback
- **Right Click**: Remove chord from pad
- **Swap Mode**: Click two pads to swap their chords

## Technologies

- Pure HTML, CSS, and JavaScript
- Web Audio API for sound generation
- Canvas API for pad rendering
- LocalStorage for saved setups
- SessionStorage for current session

## Browser Compatibility

Works in all modern browsers that support:
- Web Audio API
- Canvas API
- LocalStorage/SessionStorage

## License

MIT License

