$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
if (!(Test-Path -LiteralPath (Join-Path $root 'live\overlay.html')) -or !(Test-Path -LiteralPath (Join-Path $root 'assets\sect-haoquang-art.js'))) { throw 'Run inside the updated game folder.' }
if (!(Select-String -LiteralPath (Join-Path $root 'assets\sect-haoquang-art.js') -SimpleMatch 'V13.24 procedural Canvas lightning' -Quiet)) { throw 'Update to V13.24 Canvas lightning first.' }
$known = @{
    'assets\boss-arena.jpg' = '3B3064D4A4295A7CA386B81A0CB6F06C7EFEB6219C998F1E3777BBCFE73C43A2'
    'assets\spirit-tree-sprites\source-sprite-sheet.png' = 'ACC7E01F69A2F2B467F8998770F87D53C6D0F142785A3EBB16AED24B2500C453'
    'assets\haoquang\bac_01.png' = '55DE2F88647CAA2C29C2E2E359E82CD2B384A6D9B18F31C58F77BDE701963580'
    'assets\haoquang\bac_02.png' = '585E286E145AB71BBF35E62EEB1246218FC7C69220A8568724382430DF13BE59'
    'assets\haoquang\bac_03.png' = 'F32C19FAC65DDCF537A1EE7FD4A6FC536495BC227E9F8239629220BEDA33D1B9'
    'assets\haoquang\bac_04.png' = 'BBFE4D26ABBDFF28654DFE2E9FD0AB8DBE20AAA43D89944D6D3C589158778347'
    'assets\haoquang\bac_05.png' = '7A5643F49BC5641FEE4DA23344AAA8858AAC95C1C12E8E23B1CED2BF963BB617'
    'assets\haoquang\bac_06.png' = '6C2F6FA3CB7EE95AC399C651ECC3E615FF0568C111AF8190D9057CEA75919BB7'
    'assets\haoquang\bac_07.png' = '59FED4FDBE0DB31800C908AF5DCE05250A21A95462E1B994FB8019C7DE107A3A'
    'assets\haoquang\bac_08.png' = '42190202BC6874079AC4DD79761772DB02EE8A839833C52B3FFAAE4345A95B4A'
    'assets\haoquang\bac_09.png' = 'D3BE254DD179AA371FB008F5EB6FED543FBE4FCF3CE85F57059A2E8B931F26E4'
    'assets\haoquang\bac_10.png' = '896ABD04B62DB5D150A7691084ED6F9D36A0DB7479127E098B4A6AD0F93B7C6B'
}
$targets = @()
foreach ($rel in ($known.Keys | Sort-Object)) {
    $file = Join-Path $root $rel
    if (!(Test-Path -LiteralPath $file -PathType Leaf)) { continue }
    $node = Get-Item -LiteralPath $file -Force
    $safe = $true
    while ($null -ne $node) {
        if ($node.Attributes -band [IO.FileAttributes]::ReparsePoint) { $safe = $false; break }
        if ($node.FullName -eq $root) { break }
        $node = if ($node -is [IO.FileInfo]) { $node.Directory } else { $node.Parent }
    }
    if (!$safe -or (Get-FileHash -LiteralPath $file -Algorithm SHA256).Hash -ne $known[$rel]) { Write-Host "SKIP (modified or link): $rel"; continue }
    $targets += $file
    Write-Host "DELETE CANDIDATE: $rel"
}
if ($targets.Count -eq 0) { Write-Host 'No matching old images found.'; exit 0 }
if ((Read-Host 'Stop the game first. Type DELETE to remove only the listed images') -cne 'DELETE') { Write-Host 'Cancelled.'; exit 0 }
foreach ($file in $targets) { Remove-Item -LiteralPath $file -ErrorAction Stop; Write-Host "Deleted: $file" }
Write-Host 'Done. Player data unchanged.'
