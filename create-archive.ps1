<#
.SYNOPSIS
    Create a compressed archive of the MyBlog project for deployment on Windows.
.DESCRIPTION
    This script creates a ZIP archive of the MyBlog project, excluding unnecessary files and directories.
.EXAMPLE
    .\create-archive.ps1
    Creates a ZIP archive named myblog-yyyyMMdd-HHmmss.zip in the project root.
.EXAMPLE
    .\create-archive.ps1 -OutputPath C:\temp\myblog.zip
    Creates a ZIP archive at the specified path.
#>

[CmdletBinding()]
param(
    [Parameter(HelpMessage="Path to save the output ZIP archive")]
    [string]$OutputPath = $null
)

# Set default output path if not provided
if (-not $OutputPath) {
    $timestamp = Get-Date -Format "yyyyMMdd-HHmmss"
    $OutputPath = Join-Path -Path $PSScriptRoot -ChildPath "myblog-$timestamp.zip"
}

# Define paths to exclude from the archive
$excludePaths = @(
    "node_modules",
    "dist",
    "__pycache__",
    ".git",
    ".gitignore",
    ".gitkeep",
    "venv",
    "*.log",
    "*.tmp",
    "*.temp",
    ".vscode",
    ".idea",
    "*.swp",
    "*.bak",
    "*.sqlite3"
)

Write-Host "=== Creating MyBlog Deployment Archive ==="
Write-Host "Output Path: $OutputPath"
Write-Host "Excluding: $($excludePaths -join ", ")"
Write-Host "========================================="

# Create the archive
try {
    # Get all items recursively, then filter out excluded paths
    Write-Host "Scanning project directory..."
    $allItems = Get-ChildItem -Path $PSScriptRoot -Recurse -File | 
        Where-Object { 
            $item = $_
            $exclude = $false
            foreach ($excludePath in $excludePaths) {
                if ($item.FullName -like "*$excludePath*") {
                    $exclude = $true
                    break
                }
            }
            -not $exclude
        }
    
    # Get all directories that should be included (to preserve structure)
    $includeDirs = Get-ChildItem -Path $PSScriptRoot -Recurse -Directory | 
        Where-Object { 
            $item = $_
            $exclude = $false
            foreach ($excludePath in $excludePaths) {
                if ($item.FullName -like "*$excludePath*") {
                    $exclude = $true
                    break
                }
            }
            -not $exclude
        }
    
    Write-Host "Adding $($allItems.Count) files and $($includeDirs.Count) directories to archive..."
    
    # Create a temporary directory to build the archive structure
    $tempDir = Join-Path -Path $env:TEMP -ChildPath "myblog-deploy-$(Get-Random)"
    New-Item -Path $tempDir -ItemType Directory -Force | Out-Null
    
    try {
        # Copy files to temporary directory preserving structure
        foreach ($item in $allItems) {
            $relativePath = $item.FullName.Substring($PSScriptRoot.Length + 1)
            $destPath = Join-Path -Path $tempDir -ChildPath $relativePath
            $destDir = Split-Path -Path $destPath -Parent
            New-Item -Path $destDir -ItemType Directory -Force | Out-Null
            Copy-Item -Path $item.FullName -Destination $destPath -Force
        }
        
        # Create the archive from the temporary directory
        Compress-Archive -Path "$tempDir\*" -DestinationPath $OutputPath -CompressionLevel Optimal
        
        Write-Host "✓ Archive created successfully!"
        Write-Host "Archive size: $(Get-Item -Path $OutputPath | Select-Object -ExpandProperty Length | ForEach-Object { "{0:N2} MB" -f ($_ / 1MB) })"
        Write-Host ""
        Write-Host "To upload to server:" 
        Write-Host "1. Use an SFTP client (like WinSCP) to connect to your server"
        Write-Host "2. Upload the archive: $OutputPath"
        Write-Host "3. On the server, extract the archive: unzip myblog-*.zip"
        Write-Host ""
        Write-Host "For detailed deployment instructions, see DEPLOYMENT.md"
    
    } finally {
        # Clean up temporary directory
        if (Test-Path -Path $tempDir) {
            Remove-Item -Path $tempDir -Recurse -Force
        }
    }
    
} catch {
    Write-Error "Failed to create archive: $_"
    exit 1
}
