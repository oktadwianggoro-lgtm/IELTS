# Generates original listening-passage audio via the Windows SAPI
# text-to-speech engine (offline, no API keys, no third-party licensing
# concerns — see docs/DECISIONS.md for why this approach was chosen over
# sourcing/licensing real recordings).
#
# Reads every content/listening/*.json file, speaks each `script` turn with
# a voice chosen by speaker (alternating David/Zira per distinct speaker
# name, consistently across the whole passage), renders one continuous WAV
# per passage to a temp file, then encodes it to MP3 (mono, 64 kbps — clear
# for speech, ~5x smaller than WAV) at public/audio/listening/<audioFile>
# using the bundled ffmpeg (@ffmpeg-installer/ffmpeg). `audioFile` in the
# JSON should end in .mp3.
#
# Usage: powershell -File scripts/content/generate-listening-audio.ps1

$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Speech

$repoRoot = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
$contentDir = Join-Path $repoRoot "content\listening"
$outDir = Join-Path $repoRoot "public\audio\listening"
New-Item -ItemType Directory -Force -Path $outDir | Out-Null

$voices = @("Microsoft David Desktop", "Microsoft Zira Desktop")
$ffmpeg = Join-Path $repoRoot "node_modules\@ffmpeg-installer\win32-x64\ffmpeg.exe"
if (-not (Test-Path $ffmpeg)) { throw "ffmpeg not found at $ffmpeg - run npm install first." }

Get-ChildItem -Path $contentDir -Filter "*.json" | ForEach-Object {
    $json = Get-Content $_.FullName -Raw | ConvertFrom-Json
    $outPath = Join-Path $outDir $json.audioFile
    $wavPath = Join-Path ([System.IO.Path]::GetTempPath()) "$($json.code).wav"

    Write-Host "Generating $($json.code) -> $outPath"

    $synth = New-Object System.Speech.Synthesis.SpeechSynthesizer
    $synth.Rate = -1
    $synth.SetOutputToWaveFile($wavPath)

    $speakerVoice = @{}
    $nextVoiceIndex = 0

    foreach ($turn in $json.script) {
        $speaker = $turn.speaker
        if (-not $speakerVoice.ContainsKey($speaker)) {
            $speakerVoice[$speaker] = $voices[$nextVoiceIndex % $voices.Length]
            $nextVoiceIndex++
        }
        $synth.SelectVoice($speakerVoice[$speaker])
        $synth.Speak($turn.text)
    }

    $synth.SetOutputToNull()
    $synth.Dispose()

    & $ffmpeg -y -loglevel error -i $wavPath -ac 1 -ar 44100 -codec:a libmp3lame -b:a 64k $outPath
    if ($LASTEXITCODE -ne 0) { throw "ffmpeg failed for $($json.code)" }
    Remove-Item $wavPath -Force

    $size = (Get-Item $outPath).Length
    Write-Host "  done: $size bytes"
}

Write-Host "All listening passage audio generated."
