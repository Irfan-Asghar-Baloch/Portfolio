ISSUE-BASED REFINEMENT
See REFINEMENT_NOTES.txt for changes, test coverage and limitations.
This is the full replacement local preview, not a patch. Keep your previous ZIP.

IRFAN ASGHAR — LEWIS NEURAL VOICE PORTFOLIO PREVIEW
Private local preview. No GitHub or live website changes.

START ON WINDOWS
1. Extract this ZIP into a new folder. It contains the complete static website.
2. Open the folder containing index.html. Type cmd in Explorer's address bar.
3. Run: py -m http.server 5190 --bind 127.0.0.1
4. Open http://127.0.0.1:5190/ in Chrome or Edge.
5. Click "Talk to Irfan AI". Use the microphone or open More options > Try a question.
6. If prompted, decide whether to allow the browser's speech recognition service.
7. Open http://127.0.0.1:5190/rig-lab.html for Stage 1–3 motion comparisons.
8. Stop the local server with Ctrl+C.

WHAT IS INCLUDED
Stage 1 — Three.js physically based 3D rendering, local GLB and model materials.
Stage 2 — 13 prerecorded responses with acoustic phoneme alignment, eye contact,
natural blinking, speech morphs and aligned subtitles.
Stage 3 — word-aligned retargeted CMU wrist capture, 52 gesture events in recorded
responses, constrained elbows/forearms/fingers and coordinated upper-body movement.
Stage 4 — a local knowledge-based guide sourced from the portfolio's own case studies
and profile. Contextual follow-ups, specific facets (problem, stack, contribution,
value, validation, status, audience, demo), comparison, clarification, navigation,
guided tour, repeat, next/previous, mute, stop and close. No chat box or chat history.
The hero introduction, greeting, all project topics, guided tour and contextual
answers use Kokoro-82M v1.0 ONNX with British male voice bm_lewis at speed 0.96.
Model weights, runtime, tokenizer and voice embedding are bundled locally.
The greeting and hero introduction are pre-rendered with the exact same Lewis
embedding and model for fast playback. While they play, the 92 MB neural model
initializes in the background for arbitrary contextual replies. Slower CPUs
may take longer to generate answers. The website displays loading/generation state.
Speech inference is in a dedicated browser worker. No Windows TTS is used.
The generated waveform drives the playback clock and mouth intensity. The
estimated phoneme/subtitle/gesture plan is retimed to actual audio duration.
Prior MP3 recordings from other voices remain for rig diagnostics only.
No backend, API key, CDN, paid service or plugin is required by the application.

TEST QUESTIONS (English, one at a time)
- Tell me about DataInsightLab.
- What problem does it solve?
- What technologies does it use?
- What did he contribute?
- How can we validate it?
- Show the live demo.
- Compare DataInsightLab and EHR Demo Agent.
- Show EHR Demo Agent.
- Is the project complete?
- What is his CGPA?
- What is his FDE approach?
- How can I contact him?
- Repeat that.
- Next project.
- Take a tour.
- Stop.

PRIVACY AND LIMITATIONS
Knowledge-based guide, not a general-purpose generative LLM. It cannot reliably
answer every arbitrary question; it falls back rather than invent facts. Existing
public demo links are taken from the portfolio; no fresh external uptime check was
performed in this stage. There is no app backend or conversation persistence.
Speech recognition can depend on the browser provider and requires explicit consent
when on-device recognition is unavailable. Microphone starts only on request.
The microphone still requires testing on your computer. If the Lewis model
cannot run, captions remain available; there is no alternate voice fallback.
This is not a clone of Irfan's own voice. Lip phoneme timing remains estimated
rather than acoustic forced alignment. Neutral pose is retained while generating
audio. A muted or unavailable-voice tour pauses, rather than skipping silently.
The existing single-photo geometry and procedural/capture-adapted motion are
unchanged in appearance; human-level realism is not certified. The entry motion is
an upper-body depth transition, not full-body motion capture. Original motion and
face comparisons remain accessible in the diagnostic page. Legacy WebGL fallback
may retain earlier animation quality.

TESTS
Automated Node tests in tests/*.test.mjs (Node 24+ required only for development).
All prior stage regression checks plus grounded Q&A, follow-ups, safe demo link,
unknown/private fallback, actions, local voice selection, estimated phoneme
schedule, boundary clock and dynamic facial/body pose checks.
All 13 Node test suites passed with updated Lewis playback/controller tests.
Actual browser inference generated a valid non-silent 24 kHz Lewis waveform
from the bundled model. Browser testing uses the real neural voice engine;
microphone recognition uses simulated callbacks in the controller tests.
Actual timing varies with CPU and device. No application conversation persistence.
