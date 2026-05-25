// Canvas setup
const canvas = document.getElementById('padCanvas');
const ctx = canvas.getContext('2d');

// Pad configuration
const PAD_COUNT = 10;
const PADS_PER_ROW = 5;
const PAD_ROWS = 2;
const PAD_PADDING = 20;
const PAD_SPACING = 15;

// Calculate pad dimensions
const availableWidth = canvas.width - (PAD_PADDING * 2) - (PAD_SPACING * (PADS_PER_ROW - 1));
const availableHeight = canvas.height - (PAD_PADDING * 2) - (PAD_SPACING * (PAD_ROWS - 1));
const padWidth = availableWidth / PADS_PER_ROW;
const padHeight = availableHeight / PAD_ROWS;

// Pad storage (session-based)
let pads = [];
let selectedPadIndex = null;

// Notation preference (sharps or flats)
let useFlats = false;

// Base frequencies for all 12 notes (C4 = 261.63 Hz)
const BASE_NOTE_FREQS = {
    'C': 261.63,
    'C#': 277.18,
    'Db': 277.18,
    'D': 293.66,
    'D#': 311.13,
    'Eb': 311.13,
    'E': 329.63,
    'F': 349.23,
    'F#': 369.99,
    'Gb': 369.99,
    'G': 392.00,
    'G#': 415.30,
    'Ab': 415.30,
    'A': 440.00,
    'A#': 466.16,
    'Bb': 466.16,
    'B': 493.88
};

// Mapping between sharp and flat notation
const SHARP_TO_FLAT = {
    'C': 'C',
    'C#': 'Db',
    'D': 'D',
    'D#': 'Eb',
    'E': 'E',
    'F': 'F',
    'F#': 'Gb',
    'G': 'G',
    'G#': 'Ab',
    'A': 'A',
    'A#': 'Bb',
    'B': 'B'
};

const FLAT_TO_SHARP = {
    'C': 'C',
    'Db': 'C#',
    'D': 'D',
    'Eb': 'D#',
    'E': 'E',
    'F': 'F',
    'Gb': 'F#',
    'G': 'G',
    'Ab': 'G#',
    'A': 'A',
    'Bb': 'A#',
    'B': 'B'
};

// Convert chord name from sharp to flat notation or vice versa
function convertChordNotation(chordName, toFlats) {
    if (!chordName) return chordName;
    
    // Find the root note (first 1-2 characters)
    let root = '';
    let chordType = '';
    
    if (chordName.length > 1 && (chordName[1] === '#' || chordName[1] === 'b')) {
        root = chordName.substring(0, 2);
        chordType = chordName.substring(2);
    } else {
        root = chordName[0];
        chordType = chordName.substring(1);
    }
    
    if (toFlats) {
        const flatRoot = SHARP_TO_FLAT[root] || root;
        return flatRoot + chordType;
    } else {
        const sharpRoot = FLAT_TO_SHARP[root] || root;
        return sharpRoot + chordType;
    }
}

// Calculate frequency from semitone offset from base
function getFrequency(base, semitones) {
    return base * Math.pow(2, semitones / 12);
}

// Generate chord frequencies for a root note and chord type
function generateChordFrequencies(root, chordType) {
    const baseFreq = BASE_NOTE_FREQS[root];
    if (!baseFreq) return [];
    
    const intervals = {
        // Triads
        '': [0, 4, 7],           // Major
        'm': [0, 3, 7],          // Minor
        'dim': [0, 3, 6],        // Diminished
        'aug': [0, 4, 8],        // Augmented
        
        // 7th chords
        'maj7': [0, 4, 7, 11],   // Major 7th
        'm7': [0, 3, 7, 10],     // Minor 7th
        '7': [0, 4, 7, 10],      // Dominant 7th
        'dim7': [0, 3, 6, 9],    // Diminished 7th
        'm7b5': [0, 3, 6, 10],   // Minor 7th Flat 5 (Half-diminished)
        'maj7#5': [0, 4, 8, 11], // Major 7th Sharp 5
        
        // Extended chords
        '9': [0, 4, 7, 10, 14],      // Dominant 9th
        'maj9': [0, 4, 7, 11, 14],   // Major 9th
        'm9': [0, 3, 7, 10, 14],     // Minor 9th
        '7b9': [0, 4, 7, 10, 13],    // Dominant 7th Flat 9
        '7#9': [0, 4, 7, 10, 15],    // Dominant 7th Sharp 9
        'm7b9': [0, 3, 7, 10, 13],   // Minor 7th Flat 9
        
        // Altered chords
        '7b5': [0, 4, 6, 10],        // Dominant 7th Flat 5
        '7#5': [0, 4, 8, 10],        // Dominant 7th Sharp 5
        '7b5b9': [0, 4, 6, 10, 13],  // Dominant 7th Flat 5 Flat 9
        '7#5b9': [0, 4, 8, 10, 13],  // Dominant 7th Sharp 5 Flat 9
        
        // Suspended chords
        'sus2': [0, 2, 7],           // Suspended 2nd
        'sus4': [0, 5, 7],           // Suspended 4th
        '7sus4': [0, 5, 7, 10],      // Dominant 7th Suspended 4th
        
        // Add chords
        'add9': [0, 4, 7, 14],       // Add 9
        '6': [0, 4, 7, 9],           // Major 6th
        'm6': [0, 3, 7, 9],          // Minor 6th
        '6/9': [0, 4, 7, 9, 14],     // 6/9 chord
    };
    
    const semitones = intervals[chordType];
    if (!semitones) return [];
    
    // Generate frequencies for each interval
    return semitones.map(interval => getFrequency(baseFreq, interval));
}

// Generate all chord frequencies for all keys (using sharp notation internally)
function generateAllChordFrequencies() {
    const NOTE_FREQUENCIES = {};
    // Use sharp roots for internal storage, but support both notations
    const sharpRoots = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
    const flatRoots = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
    const chordTypes = ['', 'm', 'maj7', 'm7', '7', 'm7b5', '9', 'maj9', 'm9', '7b9', '7b5', '7#5', '7b5b9', '7#5b9', 'sus2', 'sus4', '7sus4', 'add9', '6', 'm6', 'dim', 'aug', 'dim7'];
    
    // Generate for sharp roots
    sharpRoots.forEach(root => {
        chordTypes.forEach(type => {
            const chordName = root + type;
            NOTE_FREQUENCIES[chordName] = generateChordFrequencies(root, type);
        });
    });
    
    // Also generate for flat roots (same frequencies)
    flatRoots.forEach(flatRoot => {
        const sharpRoot = FLAT_TO_SHARP[flatRoot] || flatRoot;
        chordTypes.forEach(type => {
            const flatChordName = flatRoot + type;
            const sharpChordName = sharpRoot + type;
            // Use the same frequency array as the sharp version
            if (NOTE_FREQUENCIES[sharpChordName]) {
                NOTE_FREQUENCIES[flatChordName] = NOTE_FREQUENCIES[sharpChordName];
            }
        });
    });
    
    return NOTE_FREQUENCIES;
}

const NOTE_FREQUENCIES = generateAllChordFrequencies();

// Audio context
let audioContext = null;

// Initialize pads
function initPads() {
    pads = [];
    for (let i = 0; i < PAD_COUNT; i++) {
        pads.push({
            x: 0,
            y: 0,
            width: padWidth,
            height: padHeight,
            chord: null,
            bassNote: null, // Bass note for slash chords (e.g., "C" for C/E)
            isPressed: false
        });
    }
    
    // Calculate pad positions
    for (let i = 0; i < PAD_COUNT; i++) {
        const row = Math.floor(i / PADS_PER_ROW);
        const col = i % PADS_PER_ROW;
        pads[i].x = PAD_PADDING + col * (padWidth + PAD_SPACING);
        pads[i].y = PAD_PADDING + row * (padHeight + PAD_SPACING);
    }
    
    // Load from session storage if available
    loadPadsFromSession();
}

// Save pads to session storage
function savePadsToSession() {
    const padData = pads.map(pad => ({ chord: pad.chord, bassNote: pad.bassNote }));
    sessionStorage.setItem('chordPads', JSON.stringify(padData));
}

// Load pads from session storage
function loadPadsFromSession() {
    const saved = sessionStorage.getItem('chordPads');
    if (saved) {
        try {
            const padData = JSON.parse(saved);
            padData.forEach((data, index) => {
                if (index < pads.length) {
                    if (data.chord) {
                        pads[index].chord = data.chord;
                    }
                    if (data.bassNote) {
                        pads[index].bassNote = data.bassNote;
                    }
                }
            });
        } catch (e) {
            console.error('Error loading pads from session:', e);
        }
    }
}

// Get all saved setups from localStorage
function getSavedSetups() {
    const saved = localStorage.getItem('chordPadSetups');
    if (saved) {
        try {
            return JSON.parse(saved);
        } catch (e) {
            console.error('Error loading saved setups:', e);
            return [];
        }
    }
    return [];
}

// Save setups to localStorage
function saveSetupsToStorage(setups) {
    localStorage.setItem('chordPadSetups', JSON.stringify(setups));
}

// Save current pad configuration as a named setup
function saveCurrentSetup(name) {
    if (!name || name.trim() === '') {
        alert('Please enter a name for this setup');
        return;
    }
    
    const padData = pads.map(pad => ({ chord: pad.chord, bassNote: pad.bassNote }));
    const setups = getSavedSetups();
    
    // Check if name already exists
    const existingIndex = setups.findIndex(s => s.name.toLowerCase() === name.trim().toLowerCase());
    
    const setup = {
        name: name.trim(),
        pads: padData,
        date: new Date().toISOString(),
        timestamp: Date.now()
    };
    
    if (existingIndex !== -1) {
        // Update existing setup
        if (confirm(`A setup named "${name}" already exists. Overwrite it?`)) {
            setups[existingIndex] = setup;
        } else {
            return;
        }
    } else {
        // Add new setup
        setups.push(setup);
    }
    
    // Sort by timestamp (newest first)
    setups.sort((a, b) => b.timestamp - a.timestamp);
    
    saveSetupsToStorage(setups);
    refreshSetupList();
    document.getElementById('setupNameInput').value = '';
}

// Load a saved setup
function loadSetup(setup) {
    if (!setup || !setup.pads) return;
    
    // Clear current pads
    pads.forEach(pad => {
        pad.chord = null;
        pad.bassNote = null;
    });
    
    // Load setup data
    setup.pads.forEach((data, index) => {
        if (index < pads.length) {
            if (data.chord) {
                pads[index].chord = data.chord;
            }
            if (data.bassNote) {
                pads[index].bassNote = data.bassNote;
            }
        }
    });
    
    // Also update session storage
    savePadsToSession();
    drawPads();
}

// Delete a saved setup
function deleteSetup(setupName) {
    if (!confirm(`Delete setup "${setupName}"?`)) {
        return;
    }
    
    const setups = getSavedSetups();
    const filtered = setups.filter(s => s.name !== setupName);
    saveSetupsToStorage(filtered);
    refreshSetupList();
}

// Update the setup list display
function updateSetupList(searchQuery = '') {
    const setupList = document.getElementById('setupList');
    const setups = getSavedSetups();
    
    // Filter setups by search query
    let filteredSetups = setups;
    if (searchQuery.trim() !== '') {
        const query = searchQuery.toLowerCase();
        filteredSetups = setups.filter(s => s.name.toLowerCase().includes(query));
    }
    
    setupList.innerHTML = '';
    
    if (filteredSetups.length === 0) {
        setupList.innerHTML = '<div class="setup-list-empty">No saved setups found</div>';
        return;
    }
    
    filteredSetups.forEach(setup => {
        const item = document.createElement('div');
        item.className = 'setup-item';
        
        const date = new Date(setup.date);
        const dateStr = date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        
        item.innerHTML = `
            <div class="setup-item-name">${setup.name}</div>
            <div class="setup-item-date">${dateStr}</div>
            <div class="setup-item-actions">
                <button class="setup-delete-btn" data-setup="${setup.name}">×</button>
            </div>
        `;
        
        // Load setup on click
        item.addEventListener('click', (e) => {
            // Don't load if delete button was clicked
            if (e.target.classList.contains('setup-delete-btn')) {
                return;
            }
            loadSetup(setup);
        });
        
        // Delete button handler
        const deleteBtn = item.querySelector('.setup-delete-btn');
        deleteBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            deleteSetup(setup.name);
        });
        
        setupList.appendChild(item);
    });
}

// Draw pads on canvas
function drawPads() {
    // Clear canvas
    ctx.fillStyle = '#f8f9fa';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    pads.forEach((pad, index) => {
        // Draw pad (highlight if pressed or selected for swap)
        const isSelected = swapMode && swapSourcePad === index;
        ctx.fillStyle = pad.isPressed || isSelected ? '#5568d3' : (pad.chord ? '#667eea' : '#e9ecef');
        ctx.strokeStyle = pad.chord || isSelected ? '#5568d3' : '#adb5bd';
        ctx.lineWidth = isSelected ? 3 : 2;
        
        ctx.beginPath();
        ctx.roundRect(pad.x, pad.y, pad.width, pad.height, 10);
        ctx.fill();
        ctx.stroke();
        
        // Draw pad number
        ctx.fillStyle = pad.chord ? 'white' : '#6c757d';
        ctx.font = 'bold 24px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        
        if (pad.chord) {
            // Draw pad number at top
            ctx.fillText(
                (index + 1).toString(),
                pad.x + pad.width / 2,
                pad.y + 25
            );
            
            // Draw chord name (with slash notation if bass note exists)
            ctx.fillStyle = 'white';
            let displayChord = convertChordNotation(pad.chord, useFlats);
            if (pad.bassNote) {
                const displayBass = convertChordNotation(pad.bassNote, useFlats);
                displayChord = displayChord + '/' + displayBass;
            }
            const chordLength = displayChord.length;
            const fontSize = chordLength > 8 ? 14 : (chordLength > 5 ? 16 : (chordLength > 3 ? 18 : 20));
            ctx.font = `bold ${fontSize}px sans-serif`;
            ctx.fillText(
                displayChord,
                pad.x + pad.width / 2,
                pad.y + pad.height / 2
            );
            
            // Draw constituent notes below chord name (including bass note)
            const notes = getChordNotes(pad.chord, pad.bassNote);
            if (notes.length > 0) {
                ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
                ctx.font = '12px sans-serif';
                const notesStr = notes.join(' ');
                ctx.fillText(
                    notesStr,
                    pad.x + pad.width / 2,
                    pad.y + pad.height - 20
                );
            }
        } else {
            // Empty pad - just show number in center
            ctx.fillText(
                (index + 1).toString(),
                pad.x + pad.width / 2,
                pad.y + pad.height / 2
            );
        }
    });
}

// Get pad index from mouse coordinates
function getPadIndex(x, y) {
    for (let i = 0; i < pads.length; i++) {
        const pad = pads[i];
        if (x >= pad.x && x <= pad.x + pad.width &&
            y >= pad.y && y <= pad.y + pad.height) {
            return i;
        }
    }
    return -1;
}

// Initialize audio context
function initAudioContext() {
    if (!audioContext) {
        audioContext = new (window.AudioContext || window.webkitAudioContext)();
    }
    // Resume audio context if suspended (browser autoplay policy)
    if (audioContext.state === 'suspended') {
        audioContext.resume();
    }
}

// Play a chord (handles both sharp and flat notation, optionally with bass note)
function playChord(chord, bassNote = null) {
    if (!chord) {
        return;
    }
    
    // Try to get frequencies - works with both sharp and flat notation
    let frequencies = NOTE_FREQUENCIES[chord];
    
    // If not found, try converting notation (in case stored in different format)
    if (!frequencies) {
        // Extract root and chord type
        let root = '';
        let chordType = '';
        if (chord.length > 1 && (chord[1] === '#' || chord[1] === 'b')) {
            root = chord.substring(0, 2);
            chordType = chord.substring(2);
        } else {
            root = chord[0];
            chordType = chord.substring(1);
        }
        
        // Try converting to sharp notation
        const sharpRoot = FLAT_TO_SHARP[root] || root;
        const sharpChord = sharpRoot + chordType;
        frequencies = NOTE_FREQUENCIES[sharpChord];
    }
    
    if (!frequencies) {
        console.warn('Chord not found:', chord);
        return;
    }
    
    // Add bass note frequency (one octave lower) if specified
    if (bassNote) {
        const bassFreq = BASE_NOTE_FREQS[bassNote];
        if (bassFreq) {
            // Play bass note one octave lower (divide by 2)
            frequencies = [bassFreq / 2, ...frequencies];
        }
    }
    
    initAudioContext();
    
    const oscillators = [];
    const gainNodes = [];
    
    const now = audioContext.currentTime;
    const attackTime = 0.005; // Faster attack for responsiveness
    const releaseTime = 0.5; // Slightly shorter release for cleaner rapid playback
    const volume = 0.25 / Math.sqrt(frequencies.length); // Normalize volume by number of notes
    
    // Start all notes at the same time for instant response (no stagger)
    frequencies.forEach((freq) => {
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        
        oscillator.frequency.value = freq;
        oscillator.type = 'sine';
        
        // Smooth attack and release envelope - all notes start simultaneously
        gainNode.gain.setValueAtTime(0, now);
        gainNode.gain.linearRampToValueAtTime(volume, now + attackTime);
        gainNode.gain.setValueAtTime(volume, now + attackTime + 0.05);
        gainNode.gain.exponentialRampToValueAtTime(0.001, now + releaseTime);
        
        oscillator.start(now);
        oscillator.stop(now + releaseTime);
        
        oscillators.push(oscillator);
        gainNodes.push(gainNode);
    });
}

// Store active audio nodes per pad for sustained playback
const activePadAudio = {};

// Start sustained chord playback (for hold/press down)
function startSustainedChord(padIndex, chord, bassNote = null) {
    if (!chord) {
        return;
    }
    
    // Stop any existing playback for this pad
    stopSustainedChord(padIndex);
    
    // Try to get frequencies - works with both sharp and flat notation
    let frequencies = NOTE_FREQUENCIES[chord];
    
    // If not found, try converting notation
    if (!frequencies) {
        let root = '';
        let chordType = '';
        if (chord.length > 1 && (chord[1] === '#' || chord[1] === 'b')) {
            root = chord.substring(0, 2);
            chordType = chord.substring(2);
        } else {
            root = chord[0];
            chordType = chord.substring(1);
        }
        
        const sharpRoot = FLAT_TO_SHARP[root] || root;
        const sharpChord = sharpRoot + chordType;
        frequencies = NOTE_FREQUENCIES[sharpChord];
    }
    
    if (!frequencies) {
        console.warn('Chord not found:', chord);
        return;
    }
    
    // Add bass note frequency (one octave lower) if specified
    if (bassNote) {
        const bassFreq = BASE_NOTE_FREQS[bassNote];
        if (bassFreq) {
            // Play bass note one octave lower (divide by 2)
            frequencies = [bassFreq / 2, ...frequencies];
        }
    }
    
    initAudioContext();
    
    const oscillators = [];
    const gainNodes = [];
    
    const now = audioContext.currentTime;
    const attackTime = 0.005;
    const volume = 0.25 / Math.sqrt(frequencies.length);
    
    // Create oscillators that will play continuously until stopped
    frequencies.forEach((freq) => {
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        
        oscillator.frequency.value = freq;
        oscillator.type = 'sine';
        
        // Smooth attack, then sustain at full volume
        gainNode.gain.setValueAtTime(0, now);
        gainNode.gain.linearRampToValueAtTime(volume, now + attackTime);
        gainNode.gain.setValueAtTime(volume, now + attackTime);
        
        oscillator.start(now);
        
        oscillators.push(oscillator);
        gainNodes.push(gainNode);
    });
    
    // Store audio nodes for this pad
    activePadAudio[padIndex] = {
        oscillators: oscillators,
        gainNodes: gainNodes
    };
}

// Stop sustained chord playback
function stopSustainedChord(padIndex) {
    if (!activePadAudio[padIndex]) {
        return;
    }
    
    const now = audioContext.currentTime;
    const releaseTime = 0.1; // Quick fade out
    
    // Fade out and stop all oscillators
    activePadAudio[padIndex].gainNodes.forEach(gainNode => {
        gainNode.gain.cancelScheduledValues(now);
        gainNode.gain.setValueAtTime(gainNode.gain.value, now);
        gainNode.gain.exponentialRampToValueAtTime(0.001, now + releaseTime);
    });
    
    activePadAudio[padIndex].oscillators.forEach((oscillator, index) => {
        try {
            oscillator.stop(now + releaseTime);
        } catch (e) {
            // Oscillator might already be stopped
        }
    });
    
    // Clean up
    delete activePadAudio[padIndex];
}

// Get all available chord names
function getAllAvailableChords() {
    return Object.keys(NOTE_FREQUENCIES);
}

// Get note names from a chord name (optionally with bass note)
function getChordNotes(chordName, bassNote = null) {
    if (!chordName || !NOTE_FREQUENCIES[chordName]) {
        return [];
    }
    
    // Extract root and chord type
    let root = '';
    let chordType = '';
    if (chordName.length > 1 && (chordName[1] === '#' || chordName[1] === 'b')) {
        root = chordName.substring(0, 2);
        chordType = chordName.substring(2);
    } else {
        root = chordName[0];
        chordType = chordName.substring(1);
    }
    
    // Convert to sharp notation for calculation
    const sharpRoot = FLAT_TO_SHARP[root] || root;
    
    // Get intervals from chord type
    const intervals = {
        '': [0, 4, 7], 'm': [0, 3, 7], 'dim': [0, 3, 6], 'aug': [0, 4, 8],
        'maj7': [0, 4, 7, 11], 'm7': [0, 3, 7, 10], '7': [0, 4, 7, 10],
        'dim7': [0, 3, 6, 9], 'm7b5': [0, 3, 6, 10], 'maj7#5': [0, 4, 8, 11],
        '9': [0, 4, 7, 10, 14], 'maj9': [0, 4, 7, 11, 14], 'm9': [0, 3, 7, 10, 14],
        '7b9': [0, 4, 7, 10, 13], '7#9': [0, 4, 7, 10, 15], 'm7b9': [0, 3, 7, 10, 13],
        '7b5': [0, 4, 6, 10], '7#5': [0, 4, 8, 10], '7b5b9': [0, 4, 6, 10, 13],
        '7#5b9': [0, 4, 8, 10, 13], 'sus2': [0, 2, 7], 'sus4': [0, 5, 7],
        '7sus4': [0, 5, 7, 10], 'add9': [0, 4, 7, 14], '6': [0, 4, 7, 9],
        'm6': [0, 3, 7, 9], '6/9': [0, 4, 7, 9, 14]
    };
    
    const semitones = intervals[chordType] || [];
    if (semitones.length === 0) return [];
    
    // Note names in order
    const noteNames = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
    const rootIndex = noteNames.indexOf(sharpRoot);
    if (rootIndex === -1) return [];
    
    // Calculate note names from intervals
    let notes = semitones.map(semitone => {
        const noteIndex = (rootIndex + semitone) % 12;
        let noteName = noteNames[noteIndex];
        
        // Convert to flat notation if needed
        if (useFlats) {
            noteName = SHARP_TO_FLAT[noteName] || noteName;
        }
        
        return noteName;
    });
    
    // Add bass note at the beginning if specified
    if (bassNote) {
        const displayBass = convertChordNotation(bassNote, useFlats);
        notes = [displayBass, ...notes];
    }
    
    return notes;
}

// Calculate string similarity (Levenshtein distance)
function stringSimilarity(str1, str2) {
    const s1 = str1.toLowerCase();
    const s2 = str2.toLowerCase();
    
    // Exact match
    if (s1 === s2) return 1.0;
    
    // Check if one contains the other
    if (s1.includes(s2) || s2.includes(s1)) return 0.8;
    
    // Calculate Levenshtein distance
    const matrix = [];
    for (let i = 0; i <= s2.length; i++) {
        matrix[i] = [i];
    }
    for (let j = 0; j <= s1.length; j++) {
        matrix[0][j] = j;
    }
    
    for (let i = 1; i <= s2.length; i++) {
        for (let j = 1; j <= s1.length; j++) {
            if (s2.charAt(i - 1) === s1.charAt(j - 1)) {
                matrix[i][j] = matrix[i - 1][j - 1];
            } else {
                matrix[i][j] = Math.min(
                    matrix[i - 1][j - 1] + 1,
                    matrix[i][j - 1] + 1,
                    matrix[i - 1][j] + 1
                );
            }
        }
    }
    
    const distance = matrix[s2.length][s1.length];
    const maxLength = Math.max(s1.length, s2.length);
    return 1 - (distance / maxLength);
}

// Find closest matching chords
function findClosestChords(query, maxResults = 5) {
    if (!query || query.trim() === '') return [];
    
    const queryLower = query.trim().toLowerCase();
    const allChords = getAllAvailableChords();
    const matches = [];
    
    allChords.forEach(chord => {
        const chordLower = chord.toLowerCase();
        let score = 0;
        
        // Exact match
        if (chordLower === queryLower) {
            score = 100;
        }
        // Starts with query
        else if (chordLower.startsWith(queryLower)) {
            score = 90;
        }
        // Contains query
        else if (chordLower.includes(queryLower)) {
            score = 70;
        }
        // Similarity score
        else {
            score = stringSimilarity(queryLower, chordLower) * 50;
        }
        
        if (score > 0) {
            matches.push({ chord, score });
        }
    });
    
    // Sort by score (highest first) and return top matches
    return matches
        .sort((a, b) => b.score - a.score)
        .slice(0, maxResults)
        .map(m => m.chord);
}

// Current selected bass note
let selectedBassNote = null;

// Update bass note button labels based on notation preference
function updateBassNoteButtonLabels() {
    document.querySelectorAll('.bass-note-btn').forEach(btn => {
        if (btn.dataset.bass === 'none') return;
        const bass = btn.dataset.bass;
        const sharpLabel = btn.dataset.sharp || bass;
        const flatLabel = btn.dataset.flat || bass;
        btn.textContent = useFlats ? flatLabel : sharpLabel;
    });
}

// Show chord selector
function showChordSelector(padIndex) {
    selectedPadIndex = padIndex;
    document.getElementById('selectedPad').textContent = padIndex + 1;
    // Ensure chord buttons are generated for current root
    generateChordButtons(selectedRoot);
    // Clear search input
    document.getElementById('chordSearchInput').value = '';
    document.getElementById('chordSearchResults').innerHTML = '';
    
    // Set current bass note selection
    const pad = pads[padIndex];
    selectedBassNote = pad.bassNote || null;
    updateBassNoteSelection();
    
    document.getElementById('chordSelector').classList.remove('hidden');
    // Focus search input
    setTimeout(() => document.getElementById('chordSearchInput').focus(), 100);
}

// Update bass note button selection state
function updateBassNoteSelection() {
    document.querySelectorAll('.bass-note-btn').forEach(btn => {
        btn.classList.remove('active');
        const bass = btn.dataset.bass;
        if (bass === 'none' && !selectedBassNote) {
            btn.classList.add('active');
        } else if (bass === selectedBassNote) {
            btn.classList.add('active');
        }
    });
}

// Hide chord selector
function hideChordSelector() {
    document.getElementById('chordSelector').classList.add('hidden');
    selectedPadIndex = null;
}

// Track which pad is currently being held down
let heldPadIndex = -1;
let heldPadStartTime = 0;
const HOLD_THRESHOLD = 50; // Milliseconds to distinguish click vs hold

// Handle pad activation (play chord)
function playPadChord(padIndex, isHold = false) {
    if (padIndex === -1) return;
    
    const pad = pads[padIndex];
    
    // Only play if pad has a chord assigned
    if (pad.chord) {
        // Ensure audio context is ready (resume if suspended)
        initAudioContext();
        
        if (isHold) {
            // Start sustained playback
            startSustainedChord(padIndex, pad.chord, pad.bassNote);
        } else {
            // Quick click - play brief chord
            playChord(pad.chord, pad.bassNote);
        }
        
        // Visual feedback (non-blocking)
        pad.isPressed = true;
        drawPads();
    }
}

// Track last mousedown to prevent double-triggering
let lastMouseDownPad = -1;
let lastMouseDownTime = 0;

// Swap mode state
let swapMode = false;
let swapSourcePad = null;

// Canvas mousedown handler for immediate response (plays chords on pads with chords)
canvas.addEventListener('mousedown', (e) => {
    e.preventDefault(); // Prevent text selection and other default behaviors
    
    // Don't play chords in swap mode
    if (swapMode) return;
    
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    const padIndex = getPadIndex(x, y);
    if (padIndex !== -1) {
        const pad = pads[padIndex];
        // Only play if pad has a chord (empty pads handled by click)
        if (pad.chord) {
            lastMouseDownPad = padIndex;
            lastMouseDownTime = Date.now();
            heldPadIndex = padIndex;
            heldPadStartTime = Date.now();
            
            // Start sustained playback immediately
            playPadChord(padIndex, true);
        }
    }
});

// Canvas mouseup handler - stop sustained playback
canvas.addEventListener('mouseup', (e) => {
    const now = Date.now();
    const holdDuration = now - heldPadStartTime;
    
    if (heldPadIndex !== -1) {
        // Stop sustained playback
        stopSustainedChord(heldPadIndex);
        
        // If it was a very quick click (less than threshold), also play a brief chord
        // This gives the feel of rapid clicking while still allowing holds
        if (holdDuration < HOLD_THRESHOLD) {
            const pad = pads[heldPadIndex];
            if (pad && pad.chord) {
                playChord(pad.chord, pad.bassNote);
            }
        }
        
        // Reset visual feedback
        if (pads[heldPadIndex]) {
            pads[heldPadIndex].isPressed = false;
            drawPads();
        }
        
        heldPadIndex = -1;
    }
});

// Canvas mouseleave handler (in case mouse leaves canvas while down)
canvas.addEventListener('mouseleave', () => {
    // Stop any sustained playback
    if (heldPadIndex !== -1) {
        stopSustainedChord(heldPadIndex);
        if (pads[heldPadIndex]) {
            pads[heldPadIndex].isPressed = false;
        }
        heldPadIndex = -1;
    }
    
    // Reset all pressed states
    pads.forEach(pad => {
        if (pad.isPressed) {
            pad.isPressed = false;
        }
    });
    drawPads();
    lastMouseDownPad = -1;
});

// Remove chord from a pad
function removePadChord(padIndex) {
    if (padIndex === -1) return;
    pads[padIndex].chord = null;
    pads[padIndex].bassNote = null;
    savePadsToSession();
    drawPads();
}

// Swap chords between two pads
function swapPadChords(padIndex1, padIndex2) {
    if (padIndex1 === -1 || padIndex2 === -1 || padIndex1 === padIndex2) return;
    
    const pad1 = pads[padIndex1];
    const pad2 = pads[padIndex2];
    
    // Swap chords and bass notes
    const tempChord = pad1.chord;
    const tempBass = pad1.bassNote;
    
    pad1.chord = pad2.chord;
    pad1.bassNote = pad2.bassNote;
    
    pad2.chord = tempChord;
    pad2.bassNote = tempBass;
    
    savePadsToSession();
    drawPads();
}

// Canvas right-click handler (remove chord)
canvas.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    const padIndex = getPadIndex(x, y);
    if (padIndex !== -1 && pads[padIndex].chord) {
        removePadChord(padIndex);
    }
});

// Canvas click handler (for empty pads - shows selector, or swap mode)
canvas.addEventListener('click', (e) => {
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    const padIndex = getPadIndex(x, y);
    if (padIndex !== -1) {
        const pad = pads[padIndex];
        
        // Handle swap mode
        if (swapMode) {
            if (swapSourcePad === null) {
                // First pad selected for swap
                swapSourcePad = padIndex;
                // Visual feedback - keep it highlighted
                pad.isPressed = true;
                drawPads();
            } else if (swapSourcePad === padIndex) {
                // Same pad clicked - cancel selection
                pad.isPressed = false;
                swapSourcePad = null;
                drawPads();
            } else {
                // Second pad selected - perform swap
                // Reset visual feedback on first pad
                if (pads[swapSourcePad]) {
                    pads[swapSourcePad].isPressed = false;
                }
                swapPadChords(swapSourcePad, padIndex);
                swapSourcePad = null;
                // Exit swap mode
                swapMode = false;
                const swapBtn = document.getElementById('swapMode');
                swapBtn.classList.remove('active');
                swapBtn.textContent = 'Swap Mode';
            }
            return;
        }
        
        // Normal mode - show selector only if pad is empty
        const timeSinceMouseDown = Date.now() - lastMouseDownTime;
        if (!pad.chord && (lastMouseDownPad !== padIndex || timeSinceMouseDown > 200)) {
            showChordSelector(padIndex);
        }
    }
});

// Chord types organized by category
const CHORD_TYPES = [
    // Triads
    { type: '', label: '' },
    { type: 'm', label: 'm' },
    { type: 'dim', label: 'dim' },
    { type: 'aug', label: 'aug' },
    
    // 7th chords
    { type: 'maj7', label: 'maj7' },
    { type: 'm7', label: 'm7' },
    { type: '7', label: '7' },
    { type: 'dim7', label: 'dim7' },
    { type: 'm7b5', label: 'm7b5' },
    
    // Extended chords
    { type: '9', label: '9' },
    { type: 'maj9', label: 'maj9' },
    { type: 'm9', label: 'm9' },
    { type: '7b9', label: '7b9' },
    { type: '7#9', label: '7#9' },
    { type: 'm7b9', label: 'm7b9' },
    
    // Altered chords
    { type: '7b5', label: '7b5' },
    { type: '7#5', label: '7#5' },
    { type: '7b5b9', label: '7b5b9' },
    { type: '7#5b9', label: '7#5b9' },
    
    // Suspended chords
    { type: 'sus2', label: 'sus2' },
    { type: 'sus4', label: 'sus4' },
    { type: '7sus4', label: '7sus4' },
    
    // Add chords
    { type: 'add9', label: 'add9' },
    { type: '6', label: '6' },
    { type: 'm6', label: 'm6' },
    { type: '6/9', label: '6/9' },
];

// Current selected root
let selectedRoot = 'C';

// Update root button labels based on notation preference
function updateRootButtonLabels() {
    document.querySelectorAll('.root-btn').forEach(btn => {
        const root = btn.dataset.root; // Internal root (always sharp notation)
        const sharpLabel = btn.dataset.sharp || root;
        const flatLabel = btn.dataset.flat || root;
        // Display the appropriate notation
        btn.textContent = useFlats ? flatLabel : sharpLabel;
    });
}

// Generate chord buttons for a root note
function generateChordButtons(root) {
    const container = document.getElementById('chordButtons');
    container.innerHTML = '';
    
    CHORD_TYPES.forEach(chordType => {
        const chordName = root + chordType.type;
        const button = document.createElement('button');
        button.className = 'chord-btn';
        button.dataset.chord = chordName;
        
        // Display chord name in selected notation
        const displayRoot = useFlats ? (SHARP_TO_FLAT[root] || root) : root;
        button.textContent = displayRoot + (chordType.label || '');
        
        button.addEventListener('click', () => {
            if (selectedPadIndex !== null) {
                // Store chord using the root from data-root (internal format)
                // But allow playback with either notation
                pads[selectedPadIndex].chord = chordName;
                // Keep existing bass note or use selected one
                if (selectedBassNote) {
                    pads[selectedPadIndex].bassNote = selectedBassNote;
                }
                savePadsToSession();
                drawPads();
                hideChordSelector();
                
                // Play the chord when assigned (works with both notations)
                playChord(chordName, pads[selectedPadIndex].bassNote);
            }
        });
        container.appendChild(button);
    });
}

// Display search results
function displaySearchResults(matches) {
    const resultsContainer = document.getElementById('chordSearchResults');
    resultsContainer.innerHTML = '';
    
    if (matches.length === 0) {
        resultsContainer.innerHTML = '<div class="search-no-results">No matches found</div>';
        return;
    }
    
    matches.forEach(chord => {
        const resultItem = document.createElement('div');
        resultItem.className = 'search-result-item';
        
        // Display chord in selected notation
        const displayChord = convertChordNotation(chord, useFlats);
        resultItem.textContent = displayChord;
        resultItem.dataset.chord = chord;
        
        resultItem.addEventListener('click', () => {
            if (selectedPadIndex !== null) {
                pads[selectedPadIndex].chord = chord;
                // Keep existing bass note or use selected one
                if (selectedBassNote) {
                    pads[selectedPadIndex].bassNote = selectedBassNote;
                }
                savePadsToSession();
                drawPads();
                hideChordSelector();
                playChord(chord, pads[selectedPadIndex].bassNote);
            }
        });
        
        resultsContainer.appendChild(resultItem);
    });
}

// Initialize DOM-dependent functionality
function initChordSelector() {
    // Chord search input handler
    const searchInput = document.getElementById('chordSearchInput');
    searchInput.addEventListener('input', (e) => {
        const query = e.target.value.trim();
        if (query.length > 0) {
            const matches = findClosestChords(query, 8);
            displaySearchResults(matches);
        } else {
            document.getElementById('chordSearchResults').innerHTML = '';
        }
    });
    
    // Allow Enter key to select first result
    searchInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            const results = document.querySelectorAll('.search-result-item');
            if (results.length > 0) {
                results[0].click();
            }
        }
    });
    
    // Notation toggle handlers
    document.getElementById('toggleNotation').addEventListener('click', () => {
        useFlats = false;
        document.getElementById('toggleNotation').classList.add('active');
        document.getElementById('toggleNotationFlats').classList.remove('active');
        updateRootButtonLabels();
        updateBassNoteButtonLabels();
        generateChordButtons(selectedRoot);
        drawPads(); // Redraw pads with new notation
        // Update search results if any
        const query = searchInput.value.trim();
        if (query.length > 0) {
            const matches = findClosestChords(query, 8);
            displaySearchResults(matches);
        }
    });
    
    document.getElementById('toggleNotationFlats').addEventListener('click', () => {
        useFlats = true;
        document.getElementById('toggleNotationFlats').classList.add('active');
        document.getElementById('toggleNotation').classList.remove('active');
        updateRootButtonLabels();
        updateBassNoteButtonLabels();
        generateChordButtons(selectedRoot);
        drawPads(); // Redraw pads with new notation
        // Update search results if any
        const query = searchInput.value.trim();
        if (query.length > 0) {
            const matches = findClosestChords(query, 8);
            displaySearchResults(matches);
        }
    });
    
    // Bass note button handlers
    document.querySelectorAll('.bass-note-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const bass = btn.dataset.bass;
            if (bass === 'none') {
                selectedBassNote = null;
            } else {
                selectedBassNote = bass;
            }
            updateBassNoteSelection();
            
            // If a pad is selected and has a chord, update it immediately
            if (selectedPadIndex !== null && pads[selectedPadIndex].chord) {
                pads[selectedPadIndex].bassNote = selectedBassNote;
                savePadsToSession();
                drawPads();
                // Play the chord with new bass note
                playChord(pads[selectedPadIndex].chord, selectedBassNote);
            }
        });
    });
    
    // Root button handlers
    document.querySelectorAll('.root-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            // Update active state
            document.querySelectorAll('.root-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            
            // Update selected root and generate chords
            selectedRoot = btn.dataset.root;
            generateChordButtons(selectedRoot);
        });
    });

    // Initialize root button labels and chord buttons
    updateRootButtonLabels();
    updateBassNoteButtonLabels();
    generateChordButtons('C');

    // Clear chord button
    document.getElementById('clearChord').addEventListener('click', () => {
        if (selectedPadIndex !== null) {
            pads[selectedPadIndex].chord = null;
            pads[selectedPadIndex].bassNote = null;
            savePadsToSession();
            drawPads();
            hideChordSelector();
        }
    });

    // Cancel button
    document.getElementById('cancelSelector').addEventListener('click', () => {
        hideChordSelector();
    });

    // Clear all button
    document.getElementById('clearAll').addEventListener('click', () => {
        if (confirm('Clear all chord assignments?')) {
            pads.forEach(pad => {
                pad.chord = null;
                pad.bassNote = null;
            });
            savePadsToSession();
            drawPads();
            hideChordSelector();
        }
    });
    
    // Swap mode button
    document.getElementById('swapMode').addEventListener('click', () => {
        swapMode = !swapMode;
        const swapBtn = document.getElementById('swapMode');
        
        if (swapMode) {
            swapBtn.classList.add('active');
            swapBtn.textContent = 'Cancel Swap';
            swapSourcePad = null;
        } else {
            swapBtn.classList.remove('active');
            swapBtn.textContent = 'Swap Mode';
            swapSourcePad = null;
        }
    });
    
    // Save setup button
    document.getElementById('saveSetup').addEventListener('click', () => {
        const name = document.getElementById('setupNameInput').value.trim();
        saveCurrentSetup(name);
    });
    
    // Allow Enter key to save
    document.getElementById('setupNameInput').addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            const name = e.target.value.trim();
            saveCurrentSetup(name);
        }
    });
    
    // Setup search input
    const setupSearchInput = document.getElementById('setupSearchInput');
    setupSearchInput.addEventListener('input', (e) => {
        const query = e.target.value.trim();
        updateSetupList(query);
    });
    
    // Initialize setup list
    updateSetupList();
}

// Helper function to update setup list with current search query
function refreshSetupList() {
    const searchQuery = document.getElementById('setupSearchInput').value.trim();
    updateSetupList(searchQuery);
}

// Add roundRect polyfill for older browsers
if (!CanvasRenderingContext2D.prototype.roundRect) {
    CanvasRenderingContext2D.prototype.roundRect = function(x, y, width, height, radius) {
        this.beginPath();
        this.moveTo(x + radius, y);
        this.lineTo(x + width - radius, y);
        this.quadraticCurveTo(x + width, y, x + width, y + radius);
        this.lineTo(x + width, y + height - radius);
        this.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
        this.lineTo(x + radius, y + height);
        this.quadraticCurveTo(x, y + height, x, y + height - radius);
        this.lineTo(x, y + radius);
        this.quadraticCurveTo(x, y, x + radius, y);
        this.closePath();
    };
}

// Initialize when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        initPads();
        drawPads();
        initChordSelector();
    });
} else {
    // DOM already loaded
    initPads();
    drawPads();
    initChordSelector();
}

// Handle window resize (optional enhancement)
window.addEventListener('resize', () => {
    drawPads();
});

