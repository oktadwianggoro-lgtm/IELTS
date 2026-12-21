# Pekerja untuk generate-pack-audio.ts: membacakan daftar pekerjaan (JSON) ke
# berkas WAV memakai suara Windows SAPI. Tidak dipanggil langsung.
param([Parameter(Mandatory = $true)][string]$Jobs)
$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Speech
foreach ($job in ((Get-Content $Jobs -Raw -Encoding UTF8) | ConvertFrom-Json)) {
    $synth = New-Object System.Speech.Synthesis.SpeechSynthesizer
    try {
        $synth.SetOutputToWaveFile($job.wav)
        $synth.SpeakSsml($job.ssml)
        $synth.SetOutputToNull()
    } finally {
        $synth.Dispose()
    }
}
