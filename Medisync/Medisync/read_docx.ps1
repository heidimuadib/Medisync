$Path = "C:\gyspharma\Medisync\Medisync\Medisync\Use-Case-Diagram.docx"
$Dest = "C:\gyspharma\Medisync\Medisync\Medisync\docx_extract"
Expand-Archive -Path $Path -DestinationPath $Dest -Force
$xmlContent = Get-Content "$Dest\word\document.xml" -Raw
$xml = [xml]$xmlContent
$xml.SelectNodes("//w:t", [System.Xml.XmlNamespaceManager]::new($xml.NameTable)) | Select-Object -ExpandProperty '#text'
