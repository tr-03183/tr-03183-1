<?xml version="1.0" encoding="UTF-8"?>
<xsl:stylesheet version="2.0"
  xmlns:xsl="http://www.w3.org/1999/XSL/Transform"
  xmlns:json="http://json.org/"
  exclude-result-prefixes="json">

  <!-- Example: Transforming a JSON-like XML (from ARC_0.9.9.schema.json) to OSCAL XML format -->

  <!-- Root template -->
  <xsl:template match="/">
    <oscal:catalog xmlns:oscal="http://csrc.nist.gov/ns/oscal/1.0">
      <xsl:apply-templates select="json:object/json:member[@name='controls']/json:array/json:object"/>
    </oscal:catalog>
  </xsl:template>

  <!-- Template for each control object -->
  <xsl:template match="json:object">
    "control": {
      <xsl:for-each select="json:member">
        <xsl:element name="{@name}">
          <xsl:value-of select="json:string | json:number | json:boolean"/>
        </xsl:element>
      </xsl:for-each>
    }
  </xsl:template>

</xsl:stylesheet>