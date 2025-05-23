# TR-03183-1
TR-03183-1 Controls


## Rule to apply control

How to map
Where to apply a control

## How to perform conformity assessment


## Structure

Top Level: Catalogue

Control Layer:
    Control Groups:

    - Identification and Authentication (IAC)
    - Use Control (UC)
    - System Integrity (SI)
    - Data Confidentiality (DC)
    - Restricted Data Flow (RDF)
    - Timely Response to Events (TRE)
    - Resource Availability (RA)

    Control Example:

    Human user identification and authentication
        Relates to ER

        Risks: 
            - *.Confidentialy(3).Compensation(*) 
            - *.Integrity(3).Compensation(*)
        Parameters:
            - Interface Capability: [Netwerk, adjacent Network, Local, Internal] <-TODO Do that
            - User Capabilites: [Layman, Instructed, Skilled]
            - Access Restriction: [Restricted, Non-Restriction]
        Accept: - authentication of human users through username + pw 
        Validation: Documentreview 
                
        Risks: 
            - *.Confidentialy(4).Compensation(*)
            - *.Integrity(4).Compensation(*)
    
        Parameters:
            - Interface Capability: [Netwerk, Adjacent Network, Local, Internal]
            - User Capabilites: Irrelevant
            - Access Restriction: [Restricted, Non-Restriction]
        Accept: - only unique per device default passwords or user needs to set password during initial setup 
        Validation: Documentreview

        Risks: 
            - *.Confidentialy(5).Compensation(4)
            - *.Integrity(5).Compensation(4)
        Parameters:
            - Potential Attack Vector: [Netwerk, Adjacent Network, Local, Internal]
            - User Capabilites: Irrelevant
            - Access Restriction: [Restricted, Non-Restriction]
        Accept: - capability to employ multifactor authentication for all human user access to the component
        Validation: Documentreview

        Risk: 
            - *.Confidentialy(5).Compensation(1)
            - *.Integrity(5).Compensation(1)
        Parameters:
            - Interface Capability: [Netwerk, adjacent Network, Local, Internal ]
            - User Capabilites: Irrelevant
            - Access Restriction: [Restricted, Non-Restriction]
        Accept: - capability to employ multifactor authentication at least a security token for all human user access to the component
        Validation: Documentreview
        



Implementation Layer:
    - For Manufacturer

Assessment Layer:
    - For Manufacturer


## Build on these controls

SCS - Scoped Control Set (New name for profile)