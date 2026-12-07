param([string]$Out, [string]$Route = 'make/t101-02', [string]$Profile = '', [int]$TimeoutS = 1500)
# Serve web/dist, open one headless Chrome on #/$Route?go&report, wait for the report,
# then kill only that Chrome's process tree (never other Chrome windows).
# A new -Profile folder gives a first visit (empty cache); reuse one for a return visit.
$web = Split-Path $PSScriptRoot -Parent
$py = 'C:\users\lee\projects\nodule\.venv\Scripts\python.exe'
if (-not $Profile) { $Profile = Join-Path $env:TEMP ("nodule-chrome-" + [guid]::NewGuid().ToString('N').Substring(0, 8)) }
$srv = Start-Process -FilePath $py -ArgumentList "$web\tools\serve_check.py", $Out, '--timeout', $TimeoutS -PassThru -NoNewWindow
Start-Sleep -Seconds 2
$chrome = Start-Process -FilePath 'C:\Program Files\Google\Chrome\Application\chrome.exe' -ArgumentList '--headless=new', "--user-data-dir=$Profile", '--no-first-run', '--disable-extensions', '--enable-logging', '--v=0', "http://127.0.0.1:8790/index.html#/$($Route)?go&report" -PassThru
$ok = $srv.WaitForExit(($TimeoutS + 10) * 1000)
taskkill /T /F /PID $chrome.Id | Out-Null
if (-not $ok) { taskkill /T /F /PID $srv.Id | Out-Null; 'TIMEOUT' }
"profile $Profile"
