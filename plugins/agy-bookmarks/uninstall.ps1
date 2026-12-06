param(
  [Parameter(ValueFromRemainingArguments = $true)]
  [string[]]$ForwardArgs
)

$ErrorActionPreference = 'Stop'

function Test-SupportedNode {
  param([string]$Candidate)
  if ([string]::IsNullOrWhiteSpace($Candidate) -or -not (Test-Path -LiteralPath $Candidate)) {
    return $false
  }
  try {
    & $Candidate -e "const [a,b]=process.versions.node.split('.').map((n)=>Number.parseInt(n,10)||0); process.exit(a>22||(a===22&&b>=13)?0:1);" 2>$null | Out-Null
    return ($LASTEXITCODE -eq 0)
  } catch {
    return $false
  }
}

function Find-NodeBinary {
  $cmd = Get-Command node -ErrorAction SilentlyContinue
  if ($cmd -and (Test-SupportedNode -Candidate $cmd.Source)) {
    return $cmd.Source
  }

  if ($env:APPDATA) {
    $candidates = @(
      (Join-Path $env:APPDATA 'Antigravity\bin\agy-node.exe'),
      (Join-Path $env:APPDATA 'Antigravity\bin\agy-node.cmd')
    )
    foreach ($candidate in $candidates) {
      if (Test-SupportedNode -Candidate $candidate) {
        return $candidate
      }
    }
  }

  return $null
}

$nodeBin = Find-NodeBinary
if (-not $nodeBin) {
  Write-Error "未找到可用的 Node.js >= 22.13（也未找到 Antigravity 内置 agy-node）。请先安装 Node.js >= 22.13 或确认 Antigravity 已正确安装。"
  exit 1
}

$scriptPath = Join-Path $PSScriptRoot 'scripts\uninstall.mjs'
if ($ForwardArgs -and $ForwardArgs.Count -gt 0) {
  & $nodeBin $scriptPath @ForwardArgs
} else {
  & $nodeBin $scriptPath
}
exit $LASTEXITCODE
