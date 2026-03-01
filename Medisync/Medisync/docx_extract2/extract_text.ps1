$content = Get-Content 'C:\gyspharma\Medisync\Medisync\Medisync\docx_extract2\word\document.xml' -Raw
$text = [regex]::Replace($content, '<[^>]+>', ' ')
$text = [regex]::Replace($text, '\s+', ' ')
Out-File -FilePath 'C:\gyspharma\Medisync\Medisync\Medisync\docx_extract2\clean_text.txt' -InputObject $text -Encoding UTF8
