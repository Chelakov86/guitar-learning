import type { TheoryArticle } from '../types/content';

export const theoryArticles: TheoryArticle[] = [
  {
    id: 'theory_chord_construction',
    title: 'How Chords Are Constructed',
    category: 'theory_basics',
    contentHtml: `
      <h2>Understanding Chord Construction</h2>
      <p>Chords are the foundation of harmony in music. Understanding how they're built will help you learn new chords faster and understand music theory better.</p>
      
      <h3>What is a Chord?</h3>
      <p>A chord is a combination of three or more notes played simultaneously. The most common type of chord is a <strong>triad</strong>, which consists of three notes.</p>
      
      <h3>Building Triads</h3>
      <p>Triads are built using intervals from a root note:</p>
      <ul>
        <li><strong>Major Triad:</strong> Root + Major 3rd + Perfect 5th</li>
        <li><strong>Minor Triad:</strong> Root + Minor 3rd + Perfect 5th</li>
        <li><strong>Diminished Triad:</strong> Root + Minor 3rd + Diminished 5th</li>
        <li><strong>Augmented Triad:</strong> Root + Major 3rd + Augmented 5th</li>
      </ul>
      
      <h3>Example: C Major Chord</h3>
      <p>The C major chord consists of:</p>
      <ul>
        <li>C (root)</li>
        <li>E (major 3rd)</li>
        <li>G (perfect 5th)</li>
      </ul>
      
      <p>On the guitar, these notes are arranged across different strings, which is why chord shapes exist. The same chord can be played in multiple positions on the neck.</p>
    `,
  },
  {
    id: 'theory_major_scale',
    title: 'The Major Scale',
    category: 'scales',
    contentHtml: `
      <h2>The Major Scale</h2>
      <p>The major scale is one of the most important scales in Western music. It forms the basis for understanding keys, chords, and melodies.</p>
      
      <h3>Scale Formula</h3>
      <p>The major scale follows a specific pattern of whole steps (W) and half steps (H):</p>
      <p><strong>W - W - H - W - W - W - H</strong></p>
      
      <h3>C Major Scale</h3>
      <p>Starting from C, the major scale is:</p>
      <p><strong>C - D - E - F - G - A - B - C</strong></p>
      
      <h3>Scale Degrees</h3>
      <p>Each note in the scale has a name:</p>
      <ul>
        <li>1st degree: Tonic (root)</li>
        <li>2nd degree: Supertonic</li>
        <li>3rd degree: Mediant</li>
        <li>4th degree: Subdominant</li>
        <li>5th degree: Dominant</li>
        <li>6th degree: Submediant</li>
        <li>7th degree: Leading tone</li>
        <li>8th degree: Octave (tonic again)</li>
      </ul>
      
      <h3>On the Guitar</h3>
      <p>The major scale can be played in multiple positions on the guitar neck. Learning the scale patterns helps with soloing, understanding chord progressions, and improving finger dexterity.</p>
    `,
  },
  {
    id: 'theory_pentatonic_scale',
    title: 'The Pentatonic Scale',
    category: 'scales',
    contentHtml: `
      <h2>The Pentatonic Scale</h2>
      <p>The pentatonic scale is a five-note scale that's incredibly versatile and widely used in rock, blues, and pop music.</p>
      
      <h3>Why Pentatonic?</h3>
      <p>"Penta" means five, so the pentatonic scale has five notes per octave. It's popular because:</p>
      <ul>
        <li>It sounds good over many chord progressions</li>
        <li>It's easier to learn than the full major or minor scale</li>
        <li>It's less likely to create dissonant notes</li>
      </ul>
      
      <h3>Major Pentatonic</h3>
      <p>The major pentatonic scale uses scale degrees: 1, 2, 3, 5, 6</p>
      <p>In C major: <strong>C - D - E - G - A</strong></p>
      
      <h3>Minor Pentatonic</h3>
      <p>The minor pentatonic scale uses scale degrees: 1, ♭3, 4, 5, ♭7</p>
      <p>In A minor: <strong>A - C - D - E - G</strong></p>
      
      <h3>Box Patterns</h3>
      <p>On the guitar, the pentatonic scale is typically learned as "box patterns" - specific fingerings that can be moved up and down the neck. The most common is the "minor pentatonic box" starting on the 6th string.</p>
    `,
  },
  {
    id: 'theory_open_chords',
    title: 'Open Chords Explained',
    category: 'chords',
    contentHtml: `
      <h2>Open Chords</h2>
      <p>Open chords are chords that use open strings (strings played without fretting). They're typically the first chords beginners learn.</p>
      
      <h3>What Makes a Chord "Open"?</h3>
      <p>An open chord includes at least one open string. This means you don't need to press down all the strings with your fretting hand.</p>
      
      <h3>Common Open Chords</h3>
      <p>The most fundamental open chords are:</p>
      <ul>
        <li><strong>C Major:</strong> C-E-G</li>
        <li><strong>G Major:</strong> G-B-D</li>
        <li><strong>D Major:</strong> D-F#-A</li>
        <li><strong>E Major:</strong> E-G#-B</li>
        <li><strong>A Major:</strong> A-C#-E</li>
        <li><strong>Am (A Minor):</strong> A-C-E</li>
        <li><strong>Em (E Minor):</strong> E-G-B</li>
      </ul>
      
      <h3>Why Learn Open Chords First?</h3>
      <p>Open chords are easier for beginners because:</p>
      <ul>
        <li>They require less finger strength</li>
        <li>They're used in countless songs</li>
        <li>They help develop basic chord-changing skills</li>
        <li>They sound full and rich</li>
      </ul>
      
      <h3>Tips for Learning</h3>
      <p>When learning open chords:</p>
      <ul>
        <li>Focus on clean sound - each string should ring clearly</li>
        <li>Use the tips of your fingers, not the pads</li>
        <li>Keep your thumb behind the neck for support</li>
        <li>Practice chord transitions slowly</li>
      </ul>
    `,
  },
  {
    id: 'theory_barre_chords',
    title: 'Barre Chords Explained',
    category: 'chords',
    contentHtml: `
      <h2>Barre Chords</h2>
      <p>Barre chords are moveable chord shapes that use your index finger to press down multiple strings at once, acting like a capo.</p>
      
      <h3>What is a Barre?</h3>
      <p>A barre (or bar) is when you use one finger (usually your index finger) to press down multiple strings at the same fret. This allows you to play the same chord shape in different positions on the neck.</p>
      
      <h3>Major Barre Chord Shapes</h3>
      <p>The two main barre chord shapes are based on E major and A major open chords:</p>
      <ul>
        <li><strong>E-shape barre:</strong> Based on the E major open chord, moved up the neck</li>
        <li><strong>A-shape barre:</strong> Based on the A major open chord, moved up the neck</li>
      </ul>
      
      <h3>Why Learn Barre Chords?</h3>
      <p>Barre chords unlock the entire fretboard:</p>
      <ul>
        <li>Play any major or minor chord in any key</li>
        <li>Move chord progressions to different positions</li>
        <li>Access more chord voicings and sounds</li>
        <li>Essential for playing many styles of music</li>
      </ul>
      
      <h3>Common Challenges</h3>
      <p>Barre chords can be difficult at first:</p>
      <ul>
        <li>Requires finger strength and endurance</li>
        <li>All strings must ring clearly</li>
        <li>Proper hand position is crucial</li>
      </ul>
      <p>Practice regularly and be patient - it takes time to build the necessary strength and technique.</p>
    `,
  },
  {
    id: 'theory_time_signatures',
    title: 'Understanding Time Signatures',
    category: 'rhythm',
    contentHtml: `
      <h2>Time Signatures</h2>
      <p>Time signatures tell you how many beats are in each measure and what note value gets the beat.</p>
      
      <h3>Reading Time Signatures</h3>
      <p>A time signature looks like a fraction: <strong>4/4</strong></p>
      <ul>
        <li><strong>Top number:</strong> How many beats per measure</li>
        <li><strong>Bottom number:</strong> What note value gets one beat (4 = quarter note, 8 = eighth note)</li>
      </ul>
      
      <h3>Common Time Signatures</h3>
      <ul>
        <li><strong>4/4 (Common Time):</strong> Four quarter-note beats per measure. Most common in popular music.</li>
        <li><strong>3/4 (Waltz Time):</strong> Three quarter-note beats per measure. Common in waltzes and ballads.</li>
        <li><strong>2/4:</strong> Two quarter-note beats per measure. Often used in marches.</li>
        <li><strong>6/8:</strong> Six eighth-note beats per measure, often felt as two groups of three.</li>
      </ul>
      
      <h3>Feeling the Beat</h3>
      <p>Understanding time signatures helps you:</p>
      <ul>
        <li>Count measures correctly</li>
        <li>Understand song structure</li>
        <li>Play with proper rhythm</li>
        <li>Communicate with other musicians</li>
      </ul>
    `,
  },
  {
    id: 'theory_strumming_patterns',
    title: 'Strumming Patterns and Rhythm',
    category: 'rhythm',
    contentHtml: `
      <h2>Strumming Patterns</h2>
      <p>Strumming patterns are the rhythmic foundation of rhythm guitar playing. They combine downstrokes and upstrokes to create rhythm.</p>
      
      <h3>Downstrokes and Upstrokes</h3>
      <p>There are two basic strumming directions:</p>
      <ul>
        <li><strong>Downstroke (↓):</strong> Strumming downward, usually on the beat</li>
        <li><strong>Upstroke (↑):</strong> Strumming upward, usually on the off-beat</li>
      </ul>
      
      <h3>Basic Patterns</h3>
      <p>Here are some fundamental strumming patterns in 4/4 time:</p>
      <ul>
        <li><strong>Simple Downstrokes:</strong> ↓ ↓ ↓ ↓ (one per beat)</li>
        <li><strong>Down-Up Pattern:</strong> ↓ ↑ ↓ ↑ (down on beats, up on off-beats)</li>
        <li><strong>Down-Down-Up:</strong> ↓ ↓ ↑ ↓ ↑ (variation with emphasis)</li>
      </ul>
      
      <h3>Tips for Better Strumming</h3>
      <ul>
        <li>Keep your wrist loose and relaxed</li>
        <li>Use a metronome to practice timing</li>
        <li>Start slow and gradually increase speed</li>
        <li>Focus on consistent rhythm over speed</li>
        <li>Listen to songs and try to identify their strumming patterns</li>
      </ul>
      
      <h3>Practice Approach</h3>
      <p>Practice strumming patterns:</p>
      <ol>
        <li>Without a chord first (just air strumming)</li>
        <li>With one chord (focus on the pattern)</li>
        <li>With chord changes (combine pattern and transitions)</li>
        <li>With a metronome (develop timing)</li>
      </ol>
    `,
  },
  {
    id: 'theory_guitar_anatomy',
    title: 'Guitar Anatomy and Parts',
    category: 'gear',
    contentHtml: `
      <h2>Guitar Anatomy</h2>
      <p>Understanding the parts of your guitar helps you communicate with other musicians and maintain your instrument.</p>
      
      <h3>Main Parts</h3>
      <ul>
        <li><strong>Headstock:</strong> The top part where tuning pegs are located</li>
        <li><strong>Tuning Pegs/Machines:</strong> Used to tune the strings</li>
        <li><strong>Nut:</strong> The small piece at the top of the neck that guides strings</li>
        <li><strong>Neck:</strong> The long part you hold with your fretting hand</li>
        <li><strong>Frets:</strong> Metal strips on the neck that divide it into notes</li>
        <li><strong>Fretboard/Fingerboard:</strong> The surface of the neck where you press strings</li>
        <li><strong>Body:</strong> The main part of the guitar</li>
        <li><strong>Sound Hole:</strong> The opening on acoustic guitars</li>
        <li><strong>Bridge:</strong> Where strings attach to the body</li>
        <li><strong>Saddle:</strong> The piece on the bridge that supports strings</li>
      </ul>
      
      <h3>String Numbers</h3>
      <p>Guitar strings are numbered from thinnest to thickest (or highest to lowest pitch):</p>
      <ul>
        <li><strong>1st string:</strong> High E (thinnest)</li>
        <li><strong>2nd string:</strong> B</li>
        <li><strong>3rd string:</strong> G</li>
        <li><strong>4th string:</strong> D</li>
        <li><strong>5th string:</strong> A</li>
        <li><strong>6th string:</strong> Low E (thickest)</li>
      </ul>
      
      <h3>Fret Numbers</h3>
      <p>Frets are numbered starting from the nut (0 = open string, 1 = first fret, etc.). The 12th fret is the octave of the open string.</p>
    `,
  },
  {
    id: 'theory_tuning',
    title: 'Guitar Tuning Guide',
    category: 'gear',
    contentHtml: `
      <h2>Guitar Tuning</h2>
      <p>Keeping your guitar in tune is essential for sounding good. Here's how to tune your guitar.</p>
      
      <h3>Standard Tuning</h3>
      <p>Standard tuning for a 6-string guitar (from thickest to thinnest):</p>
      <ul>
        <li><strong>E (6th string):</strong> Low E</li>
        <li><strong>A (5th string):</strong> A</li>
        <li><strong>D (4th string):</strong> D</li>
        <li><strong>G (3rd string):</strong> G</li>
        <li><strong>B (2nd string):</strong> B</li>
        <li><strong>E (1st string):</strong> High E</li>
      </ul>
      
      <h3>Tuning Methods</h3>
      <ul>
        <li><strong>Electronic Tuner:</strong> Most accurate and easiest for beginners</li>
        <li><strong>Tuning App:</strong> Use your phone's microphone</li>
        <li><strong>Relative Tuning:</strong> Tune strings relative to each other</li>
        <li><strong>Pitch Pipe/Tuning Fork:</strong> Traditional methods</li>
      </ul>
      
      <h3>Tips for Tuning</h3>
      <ul>
        <li>Always tune up to the note (if string is too high, go below and tune up)</li>
        <li>Pluck the string firmly when tuning</li>
        <li>Check tuning regularly - strings go out of tune with temperature and use</li>
        <li>New strings need more frequent tuning until they "settle"</li>
      </ul>
      
      <h3>Relative Tuning (5th Fret Method)</h3>
      <p>If you don't have a tuner, you can tune relative to one string:</p>
      <ol>
        <li>Tune the 6th string (E) to a reference (piano, tuning fork, etc.)</li>
        <li>5th string (A): Press 5th fret of 6th string, match the pitch</li>
        <li>4th string (D): Press 5th fret of 5th string, match the pitch</li>
        <li>3rd string (G): Press 5th fret of 4th string, match the pitch</li>
        <li>2nd string (B): Press 4th fret of 3rd string, match the pitch (note: 4th fret, not 5th!)</li>
        <li>1st string (E): Press 5th fret of 2nd string, match the pitch</li>
      </ol>
    `,
  },
];

