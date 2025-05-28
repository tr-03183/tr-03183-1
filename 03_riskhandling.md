# Risk-based Approach

## Relevance of (Cybersecurity) Risks

According to Article 13 and Annex I Part 1 manufacturers shall ensure
that their products are designed, developed and produced according to
the essential cybersecurity requirements set out in Part I of Annex I in
such a way that they ensure an appropriate level of cybersecurity based
on the risks. For this manufacturers shall undertake an assessment of
the (cybersecurity) risks associated with a PwDE and take the outcome of
that assessment into account during the planning, design, development,
production, delivery and maintenance phases of the product with digital
elements with a view to minimising cybersecurity risks by preventing
incidents and minimising (cybersecurity) their impact.

This approach is necessary to establish a appropriate level of cyber
security for the broad spectrum of products covered by the CRA and to
enable the manufacturer to exercise due diligence during the complete
product lifecycles with the actions and processes fitting for its
specific use case.

Risk Assessment is widely used in different use cases as every decision
has an inherent risk. For the sope of this document the term \"risk\" is
always used in the context of cybersecurity with the goal to reduce the
risk to the PwDE, the user and the environment/network of the PwDE to an
acceptable level. The term \"minimising\" as stated in the legislation
will not be used, as it is generally not the goal to reduce the
associated risk to a minimum as that is generally not feasible and not
necessary to handle risks in an appropriate manner.

## Explanation on Risk-Terms

For the risk assessment the terms asset, (cybersecurity) threat,
(cybersecurity) risk and (cybersecurity) incident will be used.

Asset: An assets is everything with value that is protected, created,
processed, stored or otherwise influenced by the PwDE. This can be data,
network, *physical or other assets* as well as the PwDE itself.

(Cybersecurity) Incident: According to Article 3 an 'incident' \"is any
event having an actual adverse effect on the security of network and
information systems\". Following this a (cybersecurity) incident is a
single cybersecurity related event with an adverse affect on the
security of assets of the PwDE.

(Cybersecurity) Threat: According to Article 3 a threat is \"Any
potential circumstance, event or action that could damage, disrupt or
otherwise adversely impact network and information systems, the users of
such systems and other person\". A threat does only conclude that there
is a potential for an incident and does not include the likelihood and
potential impact of the threat. This abstraction is necessary as an
incident can only be handled after it occurred, in contrast a threat can
be used for evaluating potential cybersecurity measures to prevent,
detect and correct incidents.

(Cybersecurity) Risk: According to Article 3 a cybersecurity risk \"is
the potential for loss or disruption caused by an incident and is to be
expressed as a combination of the magnitude of such loss or disruption
and the likelihood of occurrence of the incident\". Adding the
statements of likelihood and impact (magnitude of such loss or
disruption) to a threat, makes it possible to plan appropriate security
measures to prevent, detect and correct incidents and to prioritize
their implementation.

As this technical guideline will only handle risks related to
cybersecurity, the term cybersecurity will not be explicitly stated
anymore in conjunction with incident, threat and risk.


## Tailoring of the risk-based approach

The appropriate handling of risks is highly specific to the type of PwDE
and its *intended purpose and foreseeable use*. The risk handling in
this technical guideline is based on the ISO 31000 and constitute a
general set of activities common to risk-based approaches, which can be
used for every kind of PwDE. To simplify the risk handling for a
specific use case and to ease the implementation into existing processes
the activities as well as the input and output can generally be
customized, as long as it meets the general aspects and requirements set
out in this document. The practice of customization to a specific use
case is called \"tailoring\" and will be indicated throughout this
document if encouraged.

It is generally advisable to use well known standards and frameworks for the tailoring of the risk based approach to incorporate existing sectorial knowledge about existing product specific risks and their appropriate treatment.

This guideline can be used standalone or in conjunction with other sector specific standards using the general activities laid out in [Risk Handling](#risk-handling) and a specific approach to select controls using a [Scopeable Control Set](#working-with-scopable-control-sets)

## Risk Handling

The minimal risk handling activities as shown in figure TODO_REF consists of the risk assessment consisting of identification, analysis and evaluation of potential risks and the risk treatment to reduce risks to an acceptable level. Both activities are based on a risk context which describes the PwDE as well as criteria for the analysis and evaluation of risks.

The ISO 31000 uses the term risk management which also includes the activities \"communication and consultation\" for communicating and
coordination risks with stakeholders, \"review and monitoring\" for reviewing the existing risks assessment and reacting to new risks as
well as \"recording and reporting\" for the documentation of risks. Those activities are also partially included in the manufacturers
obligations of updating the risk assessment and reporting risks and will be described separately, if needed.

![image](images/GenericArchitecture.png)

## Risk Handling as a Process

Risk handling processes are individual based on the specific organisational needs. Generally there are some aspect to consider:

- Risk handling is iterative: It is not possible to handle all relevant risks in one go, as even with the most rigorous risk assessment there will still be risks not evaluated before as reality is complex and external factors can often change. Thus it is more important to stay flexible than to be perfect by implementing usable and structured processes able to react to change and uncertainty.

- Risk handling is multilayered: Risk handling is part of the every part of a PwDEs lifecycle with different layers of granularity, based on the relevant stakeholders from governance, design, development, production and operations. This multilayered approach will ensure an appropriate stakeholder engagement as well as multiple viewpoints necessary to get a good result. This guideline will stay on a level of granularity fit for product design as it is intended to be a help technical experts preparing for the CRA while simultaneously giving them the freedom for specific implementations.

- Risk handling is communication: The key to successful risk handling is communication as everyone involved in the PwDE is able to contribute with valuable insights and information necessary to handle risks appropriately. Thus it is important to be transparent on risks and communicate them with the relevant stakeholders within an organisation.

## Risk Context

The risk context contains all information necessary to perform the risk
assessment. The risk context is highly individual for the specific
product with digital elements and consists of the following components:

### Intended purpose and foreseeable use

Risks which only impact the manufacturer, i.e. costs of necessary
cybersecurity measures or the impact of cybersecurity measures on
potential business opportunities, are generally not considered and are
up to the manufacturer.

To assess the scope of the risk assessment it\'s necessary to define
the context of the PwDE in regards to cybersecurity. Based on Article 6
Products with digital elements shall be made available on the market
only where they meet the essential cybersecurity requirements set out in
Part I of Annex I, provided that they are properly installed,
maintained, used for their intended purpose or under conditions which
can reasonably be foreseen, and, where applicable, the necessary
security updates have been installed; and the processes put in place by
the manufacturer comply with the essential cybersecurity requirements
set out in Part I of Annex I.

This means that the manufacturer can assume that their products are used
for their intended purpose or other use cases that can be reasonably
foreseen. 'reasonably foreseeable use' means use that is not necessarily
the intended purpose supplied by the manufacturer, but which is likely
to result from reasonably foreseeable human behaviour or technical
operations or interactions.

The CRA also addresses reasonable foreseeable misuse, which is in
general not part of the risk assessment but has to be documented
according to REQ_UD TODO REF if it pose a significant security risk.
'reasonably foreseeable misuse' means the use of a product with digital
elements in a way that is not in accordance with its intended purpose,
but which may result from reasonably foreseeable human behaviour or
interaction with other systems. Intentionally malicious or detrimental
actions by the users, which deliberately endanger the security of the
PwDE or other systems, e.g. jailbreaking of a device or intentionally
configuring a product to be insecure are generally not part of intended
purpose or foreseeable use.

Based on this assumption the manufacturer can establish his risk
assessment based on the intended purpose of the product as well as the
reasonable foreseeable use. Following article 13 number 3 this includes
among other things

- The functionality of the product required to serve the intended purpose

- The potential degrees of freedom which will enable the use for
    a reasonable forseeable use not included in the intended purpose

- The (operational) environment in which the product will be used  (indoor or outside, private or office environment or other)

- The intended target user and usage scenarios ( layman or professional users, single or multi user or other)

- Length of time the product is expected to be in use

### Product architecture

Besides the intended purpose and foreseeable use a product architecture
is also necessary to perform an effective risk assessment. The
architecture is a high level technical description of the product and
should include:

- The connective capabilites of the PwDE ( WAN, Bluetooth, WLAN or other )

- The (potential) relation and communication of the PwDE with its remote data processing solutions

- The (potential) relation and communication to other PwDE

- The boundaries of the PwDE

Generally the risk context also includes the boundaries of the assessed
PwDE as the risk assessment and especially the risk treatment can often
only be sufficiently performed for products or components under the
responsibility of the manufacturer. Risks associated with components
outside of the PwDE might have to be handle by other entities. This is
generally no problem for components in scope of the CRA as they are
required to be designed, developed and produced in such a way that they
ensure an appropriate level of cybersecurity based on the risks for the
intended purpose.

For the use of this guideline the following generic architecture of a PwDE is used. The architecture contains the hardware and/or software components of the PwDE put on the market. These "placed components" are given under the control of a user diffrent from the manufacturer. This generally entails hardware products/devices as well as software products intended to be used on the infrastructure under the control a user as well as their components. This only includes components integrated by the manufacturer, additional components integrated by the user are not part of the PwDE and have to be handled seperately by the respective manufacturer.

Additional Software not directly included in the PwDE but still related to the PwDE can be handled as component of the PwDE or as a separate PwDE, as this "companion" software might be distributed independent of the PwDE.

Note: The seperation of components into different PwDEs does not have an impact on the appropriate security measures but might have an heavy impact on the applicability of standards and the catagorization into the product categories default, important 1/2 or critical. This topic is out of scope of this technical guideline.

Software which is a pure service offer independent of infrastructure of the user, i.e. I/P/SaaS without a local client, is not in scope of the CRA.

Besides the central software and hardware components, the PwDE also includes remote data processing solutions (RPDS) designed and developed by the manufacturer, or under the responsibility of the manufacturer, and the absence of which would prevent the product with digital elements from performing one of its functions (CRA Article 2).

According to CRA Article 26 additional guidance on the RDPS will be provided by the Commission.  For the meantime this technical guideline will assume that all software used for remote services or part of remote services under the responsibility of the manufacturer providing a function used by the "placed components" are "RDPS component" of the PwDE. This includes software under the responsibility of the manufacturer required for essential functionalities of the product as well as services for other product functionalities without importance for the user, like telemetry or advertisement, as these non-essential functions might also pose a risk to the product.

Placed components and RPDS components are both components of the PwDE, but will be handled sperately on occassion as not all obligations of the CRA might be feasible to be implemented for RPDS components.

The infrastructure of an RDPS component is generally not part of the PwDE as this is not necessarily software under the responsibility of the manufacturer. Nevertheless the manufacturer is responsible for the RPDS component and has to ensure secure operations by providing the necessary infrastructure.

Also other services of the manufacturer not directly associated with the PwDE may be included as an RDPS in order to handle the risks appropriately. This also includes edge cases like a manufacturers website providing software updates for manual installation by the user, as the website is not directly providing a function for the placed components of the PwDE. In this case the update section of the website can be included in the PwDE to establish the security function of secure updates, otherwise the security of updates has to be handled by the PwDE alone.

The PwDEs can depend on other third-party components integrated by the user or an infrastructure provided by the user. Although the manufacturer is not responsible for these components and infrastructure, the associated risks still have to be taken into account when performing the risk assessment if they are within intended prupose or foreseeable use.

The manufacturer is generally responsible for third-party components integrated by the manufacturer itself and has to exercise due diligence according to CRA Article 13 Part 5. How to handle risks relating third-party components integrated by the manufacturer will be discussed in risk treatment (TODO_REF).

![image](images/RiskHandlingOverview.png)

### Decision Criteria

The risk assessment aims to identify risks which have to be treated. The decision if a risk has to be treated depends on the potential impact of
the risk and other factors. To establish a comprehensible and consistent assessment the factors and criteria used for decision making have to be
established as part of the risk context.

It is generally advisable to use existing specific standards based on existing sectorial knowledge and best practices.

For the risk assessment described in this document three types of criteria will be used:

- Impact criteria contain information on types of assets and the expected base impact of an incident, based on the type of affected asset and the loss of confidentiality, integrity and availability. The base impact can be raised depending the duration of the incident, the affected number of assets or on other factors.

- Likelihood criteria contain information on the estimated likelihood of an incident, based on existing compensation provided by the context of the product.

- Acceptance criteria define which risks are acceptable, based on the potential impact and likelihood of the risk.

A strategy on using these decision criteria as well as an initial set will be provided in TODO_REF and can be tailored by the manufacturer for his specific use case based on its specific processes.

## REQ_RA 1 -- Risk Assessment

Based on the context of the PwDE it is possible to identify and analyse potential cyber security risks to the PwDE. The following requirements
are a general approach based on the ISO 31000 scoped for the purpose of assessing the cyber security risk of a PwDE in general manner. Risk
assessment consists of risk identification, risk analysis and risk evaluation.

### REQ_RA 1.1 Risk Identification

#### REQ_RA 1.1.1 Asset identification

##### General

To identify potential risks to a product is is necessary to identify the
assets of the PwDE potentially affected by the realization of a risk.
Assets are everything worth protecting.

This includes among others:

- The PwDE, its components and its functions

- Data assets collected, stored or otherwise processed by the PwDE

- Assets protected or influenced by the PwDE, including other PwDEs, financial or physical assets as well as health and safety.

To keep the list of identified assets manageable it is advisable to group assets into categories based on the usecase and general type of
asset based on an asset catalogue. The list of assets in the impact criteria (TODO_REF) may be used as a base for the asset management.

##### Input

- Functionality of the product with digital elemnts based on the intended purpose and reasonable forseeable use

- Recommended: Catalogue of common assets and asset categories

##### Requirement

The manufacturer MUST identify the assets collected, stored, processed,
protected or otherwise influenced by the PwDE.

##### Output

(Categorized) List of Assets of the PwDE

#### REQ_RA 1.1.2 Threat Modelling

##### General

It is possible to identify the potential risks to the PwDE resulting
from cyber threats to the previously identified assets.

This includes all threats with potential adverse impact to the assets of
the PwDE. This is independent of the likeliness or impact of an incident
resulting from the cyber threat as this will be considered when the to
be identified cyber risk are analysed and evaluated. Generally cyber
threats are dependent on the intended purpose and reasonable foreseeable
use of the PwDE without regards to a specific threat actor.

It is generally advisable to use a structured approach for threat
identification based on an existing threat catalogue.

As threats can affect different components of PwDE and there relations
the threat identification can be supplemented by a data flow model for
easier location of the affected components of the PwDE.

If components or RDPS of the PwDE are reused for other PwDEs, e.g. a companion app used for multiple IoT devices or a RDPS of the
manufacturer used for multiple PwDE it is generally advisable to split threat modelling and the consequent risk assessment into components for
easier reuse. This way the risk handling for a common component can be done in one place and only has to be updated for each new related
product if necessary.

##### Input

- Intended purpose and reasonable foreseeable use

- Product architecture

- List of assets

- (Optional: Threat catalogue)

##### Requirement

- The manufacturer MUST identify the threats to the assets and the potentially affected components of the PwDE.

##### Output

- List of identified risks resulting from threats and potentially affected assets and components of the PwDE

#### REQ_RA 1.2

##### General

The Analysis of an identified risks is necessary for the evaluation of the risk and includes the magnitude of the loss or disruption caused by
an incident (impact) and the likelihood of occurrence of the incident.

The impact is primarily defined through the value of the affected assets as an incident with a negative influence on an important asset
has a higher impact than a incident affecting assets of lower importance. The impact can be determined based on impact criteria
for the affected assets and additional amplifying factors, which can include the amount of affected assets and the duration of the
adverse effect. Generally the value and consequently the potential impact on an assets is dependent on the usage of the product and the
interests of the involved stakeholders, as businesses might have other priorities as a consumer.

The likelihood of an incident is influenced by several factors, which can include

- Attacker Motivation (Valueable assets raise the likelihood of an incident as there is a higher motivation for more qualified attackers)

- Communicative capabilities and communicative relations of the PwDE ( Depending on the communicative capabilities and functionality
    communication which can be accessed by external actors, the products
    might be more likely to experience an incident)

- Potential exposure of the PwDE through existing vulnerabilities

- Potential exposure of the PwDE through the operational environment

- Implemented or designed security controls

Generally, determining the likelihood of risks requires existing specific experience as well as applicable statistics and threat intelligence. To keep the estimation of likelihood comprehensible appropriate likelihood criteria have to be established.

If the impact or likelihood of an identified risk can not be assessed, because it depends on additional parameters, e.g. attacker potential,
duration of the incident, number of affected products, the identified risk should be split into multiple risks depending on the parameters.
This will result in additional identified risks extending the list generated in REQ_RA 1.1.2.*

##### Rationale on impact and likelihood

The assessment of likelihood and impact can be performed using quantitative or qualitative methods or a mix of both. It is generally advisable to use sectorial appropriate methods for the risk analysis, fitting for the specific use case.

Generally, the analysis of risks is subjective and based on the experience of the person performing the risk analysis. Additional
information to qualify or quantify the impact or likelihood of a risk enhance the reliability of the risk analysis, but rise the complexity
and effort required for the risk analysis. As it\'s generally not possible to completely, precisely and objectively assess the likelihood
and impact of risks, the effort used for the risk analysis should be put into perspective to the effort of treating a potential risk.

The result of the risk analysis is the decision, if a risk has to be treated - Yes or No. Consequently it might be more reliable and easier
to handle a potential risk, instead of taking the effort to precisely assess the impact and likelihood.

To support this statement and not give a false sense of numerical accuracy, this Technical does not use a quantitative approach. Instead a
qualitative approach using parametrized risk scenarios will be used based on asset categories and environmental compensation (TODO_REF).

##### Input

- List of identified risks

- Likelihood of an incident based on likelihood criteria

- Impact of a potential incident based on impact criteria

##### Requirement

The manufacturer MUST analyse the risks of the PwDE in regard to their
likelihood and potential impact.

##### Output

List of (analysed) risks including impact and likelihood

#### REQ_RA 1.3

##### General

After the risk have been analysed, the manufacturer needs to evaluate if the analysed risks have to be treated or can be accepted. This activity relies on acceptance criteria containing rules for the acceptance of a risk. As with other decision criteria these can be general, sector, organisation or product specific.

##### Rationale on Acceptance

It is generally possible to include additional parameters in the acceptance criteria and to define risk acceptance levels for different use cases. It might be useful to establish risk acceptance levels for separate usage scenarios, e.g. consumer, business, government to handle multiple scenarios with one set of identified risk and for easier communication of the intended use of the product.

This approach is not used in this guideline in order to keep the risk assessment flexible and generally applicable. Conceptually there is no difference as every additional parameter used to evaluate the risk acceptance can be reduced to impact and likelihood.

##### Input

- List of analysed risks

- Acceptance criteria

##### Requirement

- The manufacturer MUST evaluate the analysed risks of the PwDE
    against the acceptance criteria.

##### Output

- List of (evaluated risk), which have to be treated or have been accepted

### REQ_RA 2 Risk Treatment

Risks which a not accepted have to be treated. Treatment does not entail
the complete eradication of a risk, as that is generally not possible.
The goal of the treatment is to reduce the impact or likelihood of a
risk to an acceptable level by implementing appropriate security
measures based on the essential requirements of Annex I Part I.

The first essential requirement Part I Number 1 of Annex I states that
\"products with digital elements shall be designed, developed and
produced in such a way that they ensure an appropriate level of
cybersecurity based on the risks\". This entails that an appropriate
risk treatment based on the risk is a required part of the product
design. If the product design is properly implemented it will result in
a secure development and production.

The treatment of risks is in the responsibility of the manufacturer and
up to the process and used standard of the manufacturer. This document
will define a strategy for selecting requirements and appropriate
controls later on, which can be combined with existing standards and
processes.

#### REQ_RA 2.1

##### General

The manufacturer has to meet the applicable requirements of Annex I Part I 2 on the basis of the cybersecurity risk assessment. This requires an initial selection of the corresponding requirements based on the risks to be treated. If a risk can not be effectively treated by the manufacturer on his one, risk sharing can be used.

Generally, the risk treatment can initially be performed independent of the essential cybersecurity requirements set out in Annex I Part I 2 as a product has to ensure an appropriate level of cybersecurity based on the risks according to Annex I Part I 1. Nevertheless the PwDE has to fulfil the applicable essential requirements to be compliant with the CRA.

A specific way to select the appropriate controls used in this guideline will be discussed in [Working with scopable control sets](#working-with-scopeable-control-sets)

##### Input

- List of evaluated risk, which have to be treated

- Essential cybersecurity requirements of Annex I Part I

##### Requirement

- The manufacturer MUST select applicable essential cybersecurity requirements of Annex I Part I and corresponding appropriate controls to treat the evaluated risks and to reduce them to an acceptable risk and include the selected controls in the design of the product.

- If the manufacturer is not able to effectively lower a risk on his own he MAY also share selected risks with the manufacturer of an integrated component, the provider of a third-party RDPS or the user to reduce the risk to a acceptable level

##### Output

- List of selected controls and associated risks to be included in the design of the product

- List of selected risks to share

#### REQ_RA 2.2

##### General

If the manufacturer is not able to effectively lower the risk on his own he can use risk sharing to reduce the risk to a acceptable level. The term risk transfer can be used synonymously, but will be avoided as it is generally not possible to transfer a risk completely to a third-party. 

At a minimum the manufacturer is required to exercise and demonstrate due diligence when integrating third party software or hardware components into the PwDE according to CRA Article 13 Part 5. Due diligence includes ensuring that the integrated product is fit for purpose as well as integrating the component with regard to the intended purpose and foreseeable use of the PwDE.

Generally there a several way to share risk, depending on the other party:

- Sharing through compliance (with CRA): If the third-party component is subject to the CRA, the manufacturer can share risks if the intended purpose and foreseeable use as well as the associated handled risks of the component are sufficient for the integration in the PwDE. Other legislation with regard to cyber security, may also be suitable for risk sharing.

- Sharing through contract: If no regulation ensures that the shared risk are handled by the other party, the manufacturer can enforce the appropriate handling of risks by establishing a contract with the third-party manufacturer of the component or provider of the RDPS to meet the requirements of the CRA. This approach can be combined with existing contractual frameworks like service level agreements, underpinning contracts or data processing agreements.

- Sharing through guidance: Risks can also be shared with the user by providing sufficient guidance for setting up and maintaining the product. In this case the manufacturer has to take into account the capabilities of the user and the infrastructure of the user. This can only be done if the shared risk meets the foreseeable expectations of the user, as the user is neither legally nor contractually obliged to share the risk. A common expectation for the end consumer context is that the PwDE is secure by default and the secure configuration and operation of the PwDE needs minimal user interaction. For other cases assuming a professional integrator or administrator more risks might be transferred if within the expectation of the user. This also includes providing PwDEs for integration in other PwDEs*

It is also be possible to extend risk sharing through several steps of the supply chain, e.g. if the product integrates a third-party software using a third party RDPS which has to be explicitly enabled and agreed upon by the user in the third-party software, the manufacturer of the third-party application is able to perform risk-sharing directly with the user independent of the integrating manufacturer. This way the integrating manufacturer has to exercise due diligence when integrating the third-party software, but the usage of the third-party RDPS is purely between the user and the provider of the third-party application.

Financial risk sharing in the context of an insurance for cyber security related incident can also be additionally applied, but is generally not a valid approach to meet cyber security requirements.

Note: The sharing of risks with free open source software (FOSS) is uncommon, as these software projects often neither have the capacity,
resources and legal obligations to meet the requirements of the CRA. If the manufacturer is not able to treat the risk in relation to a FOSS
component appropriately, he may rely on a third party acting as an open-source software steward providing (payed) support for the
component. This will benefit the development of FOSS and can be a way to make FOSS viable for commercial usage*

##### Input

- List of selected risks to share

##### Requirement

- If sharing risks with a third-party component, the manufacturer MUST exercise due diligence by ensuring that the manufacturer of the integrated component is legally obliged, contractually required or otherwise able and willing to treat the risk accordingly.

- If sharing the risk with the user, the manufacturer MUST provide appropriate guidance documenting the obligations of the user. See user documentation TODO_REF

- If sharing the risk with the user, the manufacturer MUST NOT share risks with the user which not meet the foreseeable expectations of the user.

##### Output

- List of shared risks including the actions taken by the manufacturer to exercise due diligence

#### REQ_RA 2.3

##### General

The selected controls which were incorporated into the product design have to be implemented accordingly to be effective. This includes all
measures necessary to perform the development and production according to the design of the product as well as the verification that the design
is effective against the assessed risks and the implementation correct according to specification. The verification is part of the conformity
assessment required for the CRA and depends on the used module (TODO_REF) and the associated risk of the implemented control.

The verification of effectiveness should at least be done on a
conceptual level supported by a development process showing that the
manufacturer develops and produces the PwDE correctly following the
design. Generally higher risks might require additional or in depth
verification.

##### Input

- List of selected controls and associated risks to be included in the design of the PwDE

##### Requirement 

- The manufacturer MUST implement the selected controls and verify their effectiveness and correctness, in accordance with the associated risk.

##### Output

- List of implemented controls and performed verification

## REQ_RA 3 Documentation of the risk assessment 

### General

Following Article 13 Number 3 & 4 the cybersecurity risk assessment
shall be documented and included in the technical documentation required
pursuant to Article 31 and Annex VII.

Besides that, the documentation of the risk assessment is in the
interest of the manufacturer as a well structured and comprehensive
documentation can be reused as basis for an update of the risk
assessment. The usage of tools or templates for the documentation of the
risk assessment is advisable.

### Input

- Risk context

- Evaluated risks

- Shared risks

- Implemented controls

- Applicable essential requirements

### Requirement

The manufacturer MUST document the results of the risk assessment in a
comprehensive manner. This includes the risk context, the evaluated
risks including the corresponding implemented controls and shared risks
as well as the applicable essential requirements.

### Output

- Documentation of the risk assessment

## REQ_RA 4 Update Risk Assessment

### General

The cybersecurity risk assessment has to be updated as appropriate
during a defined support period according to Article 13 Number 3. An
update is appropriate every time the existing risk assessment gets
deprecated by an external or internal change in the threat context. This
is at least the case in the following events:

- Update to the product with security implications

- New vulnerability becomes known

- New threat become known, e.g. new attack methods with potential
    impact on the product

Additionally, as not all relevant events can be monitored in all cases
it is generally advisable to update the risk assessment in regular
intervals.

### Input

- Risk Assessment

- Optional: Event influencing the risk context

### Requirement

The manufacturer MUST update the risk assessment (TODO REF) when the risk context of the PwDE changes and treat new unaccepted risks accordingly.

### Output

- Updated risk assessment

## Working with Scopeable Control Sets (SCS)

This technical guideline will use an approach called "Scopeable Control Sets" (SCS) for selecting appropriate controls based on the associated risks. Following these steps:

1. Separate the PwDE into different environments. Following the [likelihood criteria](#likelihood-criteria) the environment is a tuple of access restriction, user capability and interface restriction. Note the tuple describing the environment This can be started on a component basis and refined on a interface and functions basis later on. For RDPS under its responsibility the manufacturer is able to choose the environment it is willing to provide.
2. Categorize the assets identified in [asset identification](#req_ra-111-asset-identification) according to the [impact criteria](#impact-criteria) and the environment the component of the PwDe handling the asset in is. This will result in a mapping from asset to base impact in confidentially, integrity and availability and corresponding environment.
3. Select the controls in [controls](#controls) based on the assets, impact and environment parameters, by matching 

*Example:* A PwDE handling generic PIIs for the consumer market and indoor use with a RDPS operated by the manufacturer. The RDPS stores many  PII data sets. 

1\. Environment 

A placed component with a layman consumer, restricted indoor access and connected to a remote network, resulting in (Layman, Restricted, Network) environment.
   
A RPDS component with a professional it operation, in a restricted data center and connected to a remote network, resulting in (Skilled, Restricted, Network) environment.

2\. Impact categorisation

The placed component in the (Layman, Restricted, Network) environment handles PII.Generic with an impact of C(onfidentiality):3/I(ntegrity):2/A(vailability):2.

The RDPS component in the (Layman, Restricted, Network) environment handles PII.Generic with an impact of C(onfidentiality):3/I(ntegrity):2/A(vailability):2. As many data set might be affected a amplifier of 1 will be used resulting in C(onfidentiality):4/I(ntegrity):3/A(vailability):3.

3\. Selection of controls

### Rationale on SCS

SCS are an approach to select controls applicable to security appropriate to the use case of the PwDE. 

![image](images/Environment.png)



## Impact Criteria

The impact of an incident is primarily dependent on the adversely affected assets. To estimate the potential impact of an incident the following
scale will be used:

**Impact:**

- 1 - Negligible consequences

- 2 - Minor consequences

- 3 - Moderate consequences

- 4 - Major consequences

- 5 - Catastrophic consequences

The impact is estimated by selecting the base impact from the impact criteria in the following tables based on the affected assets and the type of loss in confidentiality, integrity and availability. The criteria can be tailored if needed.


 The base impact might not be representative based on the amount of affected Assets, in case of long time impact or other additional factors. In case an amplifier will be used with SCS a scenario specific justification will be given.

Impact = BaseImpact + Amplifier

This guideline differentiates between assets to be protected and security assets required to protect the assets. The impact of security assets is equal to the assets they protect, this will be implied by the impact "*". 


**Assets** 
| Asset                  | Confidentiality | Integrity | Availability | Rationale                                                                                                                                                                                                                                                        |
| ---------------------- | --------------- | --------- | ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| PII.TechnicalNecessary | 2               | 1         | 1            | Technical necessary PII is data necessary for network communication and authentication related to a person with minor impact on confidentiality, which can not be protected without loss of function. This includes IP addresses and other technical identifiers |
| PII.Generic            | 3               | 2         | 2            | Generic PII with moderate impact in confidentiality, e.g. names, addresses, pictures or other                                                                                                                                                                    |
| PII.Important          | 4               | 3         | 2            | PII with a major impact on the associated person in case of information disclosure. This includes financial and health data. Note: This does not entail data, which is mixed with generic PII and can not be identified as important.                            |
| Other.Telemetrics      | 1               | 1         | 1            | Telemetrics containing no PII and no security relevant data have no relevant impact                                                                                                                                                                              |
| Other.Configuration    | 1               | 3         | 1            | Configuration containing no PII and no security relevant data might disturb the function of the PwDE if integrity is lost                                                                                                                                        |
| Functions.Essential    | -               | -         | 3            | Functions of the product which are required for its intended purpose and foreseeable use and whose availability has a moderate impact for the user                                                                                                               |
| Functions.NonEssential | -               | -         | 1            | Functions of the product which might be part of the intended purpose and foreseeable use but whose availability have a negligible  impact for the user, e.g. advertisement, additional information on a video stream, AI generated hints or other                |
| Functions.Safety       | -               | -         | 5            | Functions of the product in relation to safety whose availability have a major impact on the user                                                                                                                                                                |
| Functions.Network       | -               | 3         | -            | Functions of the product in relation to the network might be tampered with and used to affect adjacent networks. The base impact is estimated as moderate but can be amplified if needed.                                                                                                             |

 
**Security Assets**

| Asset                         | Confidentiality | Integrity | Availability | Rationale                                                                                                                                                                                                                                                                                                                          |
| ----------------------------- | --------------- | --------- | ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Security.Secrets              | *               | *         | *            | Secrets (api-keys, passwords or other) are used for ensuring confidentiality and integrity of many security mechanisms and their impact is in direct relation to the protected assets. This also applies to availability as without secrets functionalities or access to assets can not be performed                               |
| Security.PrivateConfiguration | *               | *         | *            | Security relevant configurations are used to ensure confidentiality and integrity and their impact is in direct relation to the protected assets. This also applies to availability as the security mechanisms might exhibit unwanted behaviour without configuration.                                                             |
| Security.PublicConfiguration  | 1               | *         | *            | Security relevant configuration, whose loss of confidentiality has no impact on the protected assets still needs to be protected in regard to integrity and availability. This includes e.g. server certificates or cypher suites for cryptographic negotiation.                                                                   |
| Security.Logs                 | *               | *         | 2            | Security relevant logs contain information which might disclose security relevant data in case of an incident or might be manipulated to hide an incident. A short term loss of availability is of minor concern. If the long term loss of availability of security relevant log data is a major concern, an amplifier can be used. |


## Likelihood Criteria 

To estimate the likelihood of an incident the following scale will be
used:

**Legend Likelihood:**

1 - Risk scenario is highly unlikely to occur

2 - Risk scenario is unlikely to occur

3 - Risk scenario is somewhat likely to occur

4 - Risk scenario is highly likely to occur

5 - Risk scenario is almost certain to occur

Generally, likelihood is highly dependent on the specific risk and
should be supported with sector specific knowledge and threat
intelligence. 

This guideline will use the a "environment" indicator for the likelihood of an incident representing the protection given by the expected operational environment of the PwDE or its components, lessening the likelihood of an incident.

This approach can be used independent of a likelihood specific attacker profile, as this information is already included in the impact in so far that the a higher impact results in a higher likelihood of attacks with higher motivation and capability.


 | Indicator             | Rationale                                                                                                                                                                                                    |
 | --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
 | Interface Restriction | Restriction on interfaces decrease the likelihood for an attack. This indicator shows the maximal assumed accessibility of the PwDE.                                       |
 | Access Restriction    | Access restrictions have an impact on the number of potential attackers and the possible attack windows, lessening the likelihood of a successful attack.                                                    |
 | User capabilities     | Unskilled users have a higher likelihood to handle the product incorrectly or are more vulnerable too social engineering attacks. This indicator is only used, if the treatment of a risk depends on a user. |
 
 Additional expectations for the operational environment can be included in this indicator for more specific scenarios including redundancy, proactive data encryption, data retention or other.



The environment indicator is estimated using the following formula:

$$ environment = round(1 +  interface restrictions * access
restriction * user capability) * 4) $$

using the interface restriction, access restriction and user
capability factors as defined below.

**Interface Restriction**

  | Value            | Rationale                                                                                                                   | Base | Factor |
  | ---------------- | --------------------------------------------------------------------------------------------------------------------------- | ---- | ------ |
  | Physical         | The PwDE communicates internally and can be accessed by physical manipulation. In case of software products this entails a manipulation of the software | 10%  | 38%    |
  | Local            | The PwDE communicates via local interfaces or by using local software interfaces, e.g inter process communication        | 20%  | 55%    |
  | Adjacent network | The PwDE communicates with an adjacent network, e.g. bluetooth, nfc, wifi or a local IP subnet.     | 50%  | 80%    |
  | Network          | The PwDE communicates with a remote network one or more network hoops away.                                                     | 100% | 100%   |

**Access Restrictions**

  | Value             | Rationale                                                                                                                                                                                                                                              | Base | Factor |
  | ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---- | ------ |
  | Restricted        | The access to the PwDE is restricted, only a group of known people have access to the PwDE.                                                                                                                                                            | 10%  | 42%    |
  | Public Restricted | Public access is intended or unavoidable, but the PwDE is normally supervised by an authorized person. The window for an attack is generally limited.                                                                                                  | 20%  | 58%    |
  | Movable           | Public access is intended or unavoidable, but the PwDE is normally supervised by an authorized person. The PwDE is movable and can be removed by an attacker. The window for an attack is generally limited, but can be extended by moving the object. | 50%  | 81%    |
  | Non Restricted    | No particular access restriction, there is no limitation on potential attacker and attack window. This also applies if the local access is restricted, but the attack can be executed without local access.                                            | 100% | 100%   |

**User Capability**

| Value            | Rationale                                                                                                                                                                                                           | Base | Factor |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---- | ------ |
| Non-user-related | User Capabilities have no impact on the likelihood of an incident                                                                                                                                                   | 100% | 100%   |
| Skilled          | A skilled user, e.g. an IT professional, is not likely to exposed the product unnecessarily through insufficient handling and configuration and is able to enhance the security of the PwDE using his own expertise | 20%  | 58%    |
| Instructed       | An instructed user, e.g. a craftsman or IT security savvy user who read the manual, is is not likely to exposed the product unnecessarily through insufficient handling and configuration                           | 50%  | 81%    |
| Layman           | A not particular skilled user, is likely to exposed the product unnecessarily through insufficient handling and configuration                                                                                       | 100% | 100%   |

**Note on mathematical interpretation:**

As stated before the mathematical precise calculation of impact and
especially likelihood is not particular feasible. The \"calculated\"
likelihood in form of environment is just an indicator used to simplify risk the analysis and is not perfect. It is always possible to deviate from the calculated
likelihood using a rationale based on experience and threat
intelligence.

Instead of the formula the environment indicator can also be expressed
with a lookup table. This
approach was not used as it will get increasingly confusing with
additional parameters.

The factors used for the formula are derived the following approach:

-   The fixed factors 1 and 4 are based on the number of the target
    scale 1 to 5.

-   For every indicator a factor is estimated using a value
    x\>=0 and x\<=1. The factor is calculated based on estimated base
    percentages b and f =(number of factors)\^2 following thew formula
    factor = Log_f( (b\*(f-1))+1). This is done in order to compensate
    the multiplication used in the calculation of the risk indicator.

-   The factor 1 has no effect on the calculation and can also be used
    if a value has no impact on the calculation, e.g. Value
    \"Non-user-related\" for User Capabilities. Every lower factor has a
    beneficial on the likelihood.

## Acceptance Criteria 

A risk can be classified based on its likelihood and potential impact.
The following scale will be used:

**Risk Classification:**

- 1 - Very Low
- 2 - Low
- 3 - Moderate
- 4 - High
- 5 - Very high

**Acceptance Rule:**

Every Low and Very Low Risk can be accepted, every other risk has to be
treated.

  | Environment \ Impact | 1   | 2   | 3   | 4   | 5   |
  | --------------------- | --- | --- | --- | --- | --- |
  | 5                     | 1   | 1   | 1   | 2   | 3   |
  | 4                     | 1   | 1   | 2   | 3   | 3   |
  | 3                     | 2   | 2   | 3   | 3   | 4   |
  | 2                     | 2   | 3   | 4   | 4   | 5   |
  | 1                     | 2   | 4   | 5   | 5   | 5   |

