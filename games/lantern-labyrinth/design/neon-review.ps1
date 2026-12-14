[CmdletBinding()]
param(
    [ValidateNotNullOrEmpty()]
    [string] $Question = 'Investigate remaining Firefox performance bottlenecks in Bellwick after the market unlocks and during dungeon gameplay. Check game.js, combat.js and style.css. Account for cached shadows, tree culling and resolution limits.'
)

$ErrorActionPreference = 'Stop'
$cli = Join-Path $HOME 'AppData/Local/agy/bin/agy.exe'
if (-not (Test-Path -LiteralPath $cli -PathType Leaf)) {
    $cli = (Get-Command agy -CommandType Application -ErrorAction Stop).Source
}
$brief = @"
You are the independent reviewer for The Hollow Bell. Read only relevant game source under this working directory. Do not modify files, change settings, launch apps or delegate further.
$Question
Give up to three ranked findings with file and function references, concrete fixes and verification steps. Separate observations from hypotheses. Return the report directly in under 400 words.
"@
Push-Location -LiteralPath (Split-Path -Parent $PSScriptRoot)
try {
    & $cli --model gemini-4-neon-high --mode plan -p $brief
    if ($LASTEXITCODE -ne 0) { throw "Neon review exited with code $LASTEXITCODE." }
} finally {
    Pop-Location
}
