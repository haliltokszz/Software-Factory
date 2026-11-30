$ErrorActionPreference = 'Stop'
$node = Get-Command node -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1
if (-not $node) {
    [Console]::Error.WriteLine('Node.js was not found on PATH. Install Node.js, then run this script again.')
    exit 1
}

& $node.Source (Join-Path $PSScriptRoot 'setup.mjs') @args
exit $LASTEXITCODE
