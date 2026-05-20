# Voiceover Agent

AI voice director for product demos. A local-first Next.js app for creating personal demo voiceovers.

https://youtu.be/N2ymYrBpves

[![Plulto CLI Demo](https://github.com/user-attachments/assets/62001263-bd5d-4c6f-b469-0f1766b9efa0)](https://youtu.be/N2ymYrBpves)


## Local Foundation

- Next.js + TypeScript
- Tailwind CSS
- SQLite metadata at `data/voiceover.db`
- Local file storage under `storage/`
- No Supabase, Firebase, S3, cloud database, or authentication

## Run Locally

```bash
npm install
npm run db:init
npm run dev
```

Open `http://localhost:3000`.

## Local Folders

```text
data/
  voiceover.db
storage/
  audio/
  scripts/
  exports/
  uploads/
```

Generated voiceover audio is saved to `storage/audio`.

## Database

Initialize or repair the local SQLite database:

```bash
npm run db:init
```

Stage 2 creates:

- `voiceover_projects`: project metadata, scripts, personality, provider, selected voice ID, audio file path, status, timestamps, notes
- `voice_profiles`: reusable narration personalities with provider settings and ElevenLabs tuning defaults

The database stores only file paths for audio. Binary audio files stay in `storage/audio`.

Stage 5 also stores `script_hash` on generated projects so repeated voiceovers with the same optimized script, provider, voice ID, and personality can reuse an existing local MP3 without calling ElevenLabs again.

## Environment

Copy `.env.example` to `.env.local` and add keys when you want cloud providers enabled.

```env
ELEVENLABS_API_KEY=
OPENAI_API_KEY=
DEFAULT_TTS_PROVIDER=elevenlabs
```

Without API keys, script optimization uses the local fallback. Voiceover generation saves the optimized script locally and shows a clear message that final audio requires a TTS provider API key.

## Navigation

- New Voiceover: `/`
- Project History: `/projects`
- Settings: `/settings`

## Project History

The `/projects` dashboard is a reusable library for saved demo voiceovers. It supports search by title, filtering by voice personality and platform, opening prior projects, editing scripts and delivery notes, regenerating audio, duplicating a project for a new demo, and deleting old entries.

## Downloads

Generated audio can be previewed in the app and downloaded as MP3 from the creation page or project history.

## Voiceover Workflow

1. Paste the raw script on the left.
2. Choose a voice personality, platform, and duration preference.
3. Click **Optimize for Voiceover**.
4. Review and edit the optimized narration on the right.
5. Click **Generate Voiceover** to create a local MP3 preview.
6. Save the project metadata to SQLite or download the MP3.

## MVP Scope

The first working version focuses on the personal script-to-audio loop:

1. Paste script.
2. Select personality.
3. Optimize script for voiceover.
4. Edit optimized script.
5. Generate ElevenLabs audio.
6. Save project locally.
7. Preview audio.
8. Download MP3.
9. Reuse previous projects.

Not in the first MVP: video export, multi-user login, cloud storage, team collaboration, payments, public sharing, full timeline editing, real-time voice agents, or voice cloning workflow.

## Cost Controls

- Character count and estimated ElevenLabs credit usage are shown before generation.
- Scripts over 5,000 characters show a warning.
- A Settings toggle can require confirmation before generating scripts over 3,000 characters.
- Repeated generations use a local cache keyed by optimized script, voice provider, voice ID, and personality.
- You can optimize scripts without generating audio.

## TTS Providers

The app uses a provider abstraction under `lib/ttsProviders`:

- `elevenlabs`: final MP3 generation when `ELEVENLABS_API_KEY` is configured.
- `localMock`: script-only fallback when no final TTS provider is available.
- `browserSpeechMock`: reserved for future browser speech preview support, not final export audio.
