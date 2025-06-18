# Set-PSDebug -Debug 1
$doc = "tr-03183"

rm -Recurse ./build -ErrorAction SilentlyContinue
mkdir  build/controls  -ErrorAction SilentlyContinue
gci controls/*.json | % {
    $filename = $_.Name.Split(".")[0];
    Write-Host "Processing $filename"
    npx xslt3-he -xsl:xslt/controls-to-oscal.xsl -o:build/controls/$filename.json -json:$_.FullName ;
    npx xslt3-he -xsl:xslt/controls-to-asciidoc.xsl -o:build/controls/$($filename + ".adoc") -json:$_.FullName ;
    Write-Output "include::$filename.adoc[]" | Out-File -Append -Encoding utf8 -FilePath build/controls/04_controls.adoc;
 
}

npx asciidoctor --require @asciidoctor/docbook-converter -b docbook -D build .\00_$doc.adoc 
npx asciidoctor -b html5 -D build .\00_$doc.adoc 