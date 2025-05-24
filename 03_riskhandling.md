# Relevance of (Cybersecurity) Risks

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

# Explanation on Risk-Terms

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

# Tailoring of the risk-based approach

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

It is generally advisable to use well known standards and frameworks for
the tailoring of the risk based approach to incorporate existing
sectorial knowledge about existing product specific risks and their
appropriate treatment. 

This guideline can be used standalone or in conjuntion with other sector specific standards.

# Risk Handling

The minimal risk handling activities as shown in figure TODO REF
consists of the risk assessment consisting of identification,
analysis and evaluation of potential risks and the risk treatment to
reduce risks to an acceptable level. Both activities are based on a risk
context which describes the PwDE as well as criteria for the analysis
and evaluation of risks.


The ISO 31000 uses the term risk management which also includes the
activities \"communication and consultation\" for communicating and
coordination risks with stakeholders, \"review and monitoring\" for
reviewing the existing risks assessment and reacting to new risks as
well as \"recording and reporting\" for the documentation of risks.
Those activities are also partially included in the manufacturers
obligations of updating the risk assessment and reporting risks and will
be described separately, if needed.

![image](images/GenericArchitecture.png)

## Risk Context

The risk context contains all information necessary to perform the risk
assessment. The risk context is highly individual for the specific
product with digital elements and consists of the following components:

### Intended purpose

*Risks which only impact the manufacturer, i.e. costs of necessary
cybersecurity measures or the impact of cybersecurity measures on
potential business opportunities, are generally not considered and are
up to the manufacturer.*

*To assess the scope of the risk assessment it\'s necessary to define
the context of the PwDE in regards to cybersecurity. Based on Article 6
Products with digital elements shall be made available on the market
only where they meet the essential cybersecurity requirements set out in
Part I of Annex I, provided that they are properly installed,
maintained, used for their intended purpose or under conditions which
can reasonably be foreseen, and, where applicable, the necessary
security updates have been installed; and the processes put in place by
the manufacturer comply with the essential cybersecurity requirements
set out in Part I of Annex I.*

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

- The potential degrees of freedom which will enable the customer for
    a reasonable forseeable use not included in the intended purpose

- The (operational) environment in which the product will be used  (indoor or outside, private or office environment or other)

- The intended target user and usage scenarios ( layman or professional users, single or multi user or other)

- Length of time the product is expected to be in use

### Product architecture {#scroll-bookmark-8}

Besides the intended purpose and foreseeable use a product architecture
is also necessary to perform an effective risk assessment. The
architecture is a high level technical description of the product and
should include:

- The connective capabilites of the PwDE ( WAN, Bluetooth, WLAN or other )

- The (potential) relation and communication of the PwDE with its
    remote data processing solutions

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

Note: The seperation of components into diffrent PwDEs does not have an impact on the appropriate security measures but might have an heavy impact on the applicability of standards and the catagorization into the product categories default, important 1/2 or critical. This topic will not be handled in this technical guideline and is currently unsolved.

Software which is a pure service offer independent of infrastructure of the user, i.e. I/P/SaaS without a local client, is not in scope of the CRA.

Besides the central software and hardware components, the PwDE also includes remote data processing solutions (RPDS) designed and developed by the manufacturer, or under the responsibility of the manufacturer, and the absence of which would prevent the product with digital elements from performing one of its functions (CRA Article 2).

According to CRA Article 26 additional guidance on the RDPS will be provided by the Commission.  For the meantime this technical guideline will assume that all software used for remote services or part of remote services under the responsibility of the manufacturer providing a function used by the "placed components" are "RDPS component" of the PwDE. This includes software under the responsibility of the manufacturer required for essential functionalities of the product as well as services for other product functionalities without importance for the user, like telemetry or advertisement, as these non-essential functions might also pose a risk to the product.

Placed components and RPDS components are both components of the PwDE, but will be handled sperately on occassion as not all obligations of the CRA are feasible to be implemented for RPDS components.

The infrastructure of an RDPS component is generally not part of the PwDE as this is not necessarily software under the responsibility of the manufacturer. Nevertheless the manufacturer is responsible for the RPDS component and has to ensure secure operations by providing the necessary infrastructure.

Also other services of the manufacturer not directly associated with the PwDE may be included as an RDPS in order to handle the risks appropriately. This also includes edge cases like a manufacturers website providing software updates for manual installation by the user, as the website is not directly providing a function for the placed components of the PwDE. The update section of the website can be included in the PwDE to establish the security function of secure updates.

The PwDEs can depend on other third-party components not integrated by
the manufacturer itself, i.e. products and services integrated by the
user, an environment and infrastructure provided by the user as well as
public or third-pary infrastructure. Although the manufacturer is not
responsible for these components and other external dependencies, the
associated risks still have to be taken into account when performing the
risk assessment.

The manufacturer is generally responsible for third-party components integrated by the manufacturer itself and has to exercise due diligence according to CRA Article 13 Part 5. How to handle risks relating third-party components integrated by the manufacturer will be discussed in risk treatment (TODO_REF).

![image](images/RiskHandlingOverview.drawio)

### Decision Criteria {#scroll-bookmark-9}

The risk assessment aims to identify risks which have to be treated. The
decision if a risk has to be treated depends on the potential impact of
the risk and other factors. To establish a comprehensible and consistent
assessment the factors and criteria used for decision making have to be
established as part of the risk context.

It is generally advisable to use existing specific standards based on
existing sectorial knowledge and best practices.

For the risk assessment described in this document three types of criteria will be used:

Impact criteria contain information on types of assets and the expected base impact of an
incident from 1 to 5, based on the type of affected asset and the loss of confidentiality, integrity, availability and safety. 
The base impact can be raised depending the duration of the incident, the affected number of assets or on other factors. An initial set of impact criteria will be provided in TODO_REF and can be tailored by the manufacturer for his specific use case.

Compensation criteria contain information on the estimated likelihood of an incident on the scale 1 - 5, based on existing compensation provided by the context of the product. An initial set of compensation criteria criteria will be provided in TODO_REF and can be tailored by the manufacturer for his specific use case.

Acceptance criteria define which risks are acceptable, based on the potential impact and likelihood of the risk. An initial set of
acceptance criteria will be provided in TODO_REF and can be tailored by the manufacturer for his specific use case.

## REQ_RA 1 -- Risk Assessment {#scroll-bookmark-10}

Based on the context of the PwDE it is possible to identify and analyse potential cyber security risks to the PwDE. The following requirements
are a general approach based on the ISO 31000 scoped for the purpose of assessing the cyber security risk of a PwDE in general manner. Risk
assessment consists of risk identification, risk analysis and risk evaluation.

### REQ_RA 1.1 Risk Identification {#scroll-bookmark-11}

#### REQ_RA 1.1.1 Asset identification {#scroll-bookmark-12}

#### General {#scroll-bookmark-13}

To identify potential risks to a product is is necessary to identify the
assets of the PwDE potentially affected by the realization of a risk.
Assets are everything worth protecting.

This includes among others:

- The PwDE, its components and its functions

- Data assets collected, stored or otherwise processed by the PwDE

- Assets protected or influenced by the PwDE, including other PwDEs,
    financial or physical assets as well as health and safety.

To keep the list of identified assets manageable it is advisable to
group assets into categories based on the usecase and general type of
asset based on an asset catalogue. The list of assets in the impact
criteria (TODO_REF) may be used as a base for the asset management, but
is generally not sufficient.

#### Input {#scroll-bookmark-14}

-   Functionality of the product with digital elemnts based on the
    intended purpose and reasonable forseeable use

-   Recommended: Catalogue of common assets and asset categories

#### Requirement {#scroll-bookmark-15}

The manufacturer MUST identify the assets collected, stored, processed,
protected or otherwise influenced by the PwDE.

#### Output {#scroll-bookmark-16}

(Categorized) List of Assets of the PwDE

#### REQ_RA 1.1.2 Threat Modelling {#scroll-bookmark-17}

#### General {#scroll-bookmark-18}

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

If components or RDPS of the PwDE are reused for other PwDEs, e.g. a
companion app used for multiple IoT devices or a RDPS of the
manufacturer used for multiple PwDE it is generally advisable to split
threat modelling and the consequent risk assessment into components for
easier reuse. This way the risk handling for a central component can be
done in one place and only has to be updated for each new related
product if necessary.

#### Input {#scroll-bookmark-19}

- Intended purpose and reasonable forseeable use

- Product architecture

- List of assets

- (Optional: Threat catalogue)

#### Requirement {#scroll-bookmark-20}

-   The manufacturer MUST identify the threats to the assets and the
    potentially affected components of the PwDE.

#### Output {#scroll-bookmark-21}

-   *List of identified risks resulting from threats and potentially
    affected assets* and components of the PwDE

### REQ_RA 1.2 {#scroll-bookmark-22}

#### General {#scroll-bookmark-23}

*The Analysis of an identified risks is necessary for the evaluation of
the risk and includes the magnitude of the loss or disruption caused by
an incident (impact) and the likelihood of occurrence of the incident.*

*The impact is primarily defined through the value of the affected
assets as an incident with a negative influence on an important asset
has a higher impact than a incident affecting assets of lower
importance. The impact can be determined based on the impact criteria
for the affected assets and additional amplifying factors, which can
include the* *amount of affected assets and the* *duration of the
adverse effect. Generally the value and consequently the potential
impact on an assets is dependent on the usage of the product and the
interests of the involved stakeholders, as businesses might have other
priorities as a consumer.*

*An initial set of impact criteria for common asset types is supplied
with TODO_REF and can be reused for further development.*

*The likelihood of an incident is influenced by several factors, which
can include*

- *Attacker Motivation (Valueable assets raise the likelihood of an
    incident as there is a higher motivation for more qualified
    attackers)*

- *Communicative capabilities and communicative relations of the PwDE
    ( Depending on the communicative capabilities and functionality
    communication which can be accessed by external actors, the products
    might be more likely to experience an incident)*

- *Potential Exposure of the PwDE through existing vulnerabilities*

- *Potential Exposure of the PwDE through the operational environment*

- *Implemented or designed security controls*

*Generally, determining the likelihood of risks requires existing
specific experience as well as applicable statistics and threat
intelligence.*

*If the impact or likelihood of an identified risk can not be assessed,
because it depends on additional parameters, e.g. attacker potential,
duration of the incident, number of affected products, the identified
risk should be split into multiple risks depending on the parameters.
This will result in additional identified risks extending the list
generated in REQ_RA 1.1.2.*

#### Rationale on impact and likelihood {#scroll-bookmark-24}

The assessment of likelihood and impact can be performed using
quantitative or qualitative methods or a mix of both. It is generally
advisable to use sectorial appropriate methods for the risk analysis,
fitting for the specific use case.

Generally, the analysis of risks is subjective and based on the
experience of the person performing the risk analysis. Additional
information to qualify or quantify the impact or likelihood of a risk
enhance the reliability of the risk analysis, but rise the complexity
and effort required for the risk analysis. As it\'s generally not
possible to completely, precisely and objectively assess the likelihood
and impact of risks, the effort used for the risk analysis should be put
into perspective to the effort of treating a potential risk.

The result of the risk analysis is the decision, if a risk has to be
treated - Yes or No. Consequently it might be more reliable and easier
to handle a potential risk, instead of taking the effort to precisely
assess the impact and likelihood.

To support this statement and not give a false sense of numerical
accuracy, this Technical does not use a quantitative approach. Instead a
qualitative approach using parametrized risk scenarios will be used
based on the impact criteria (TODO_REF) and likelihood criteria
(TODO_REF).

#### Input {#scroll-bookmark-25}

-   List of identified risks

-   Likelihood of occurrence of an incident

-   Impact of a potential incident based on impact criteria

#### Requirement {#scroll-bookmark-26}

The manufacturer MUST analyse the risks of the PwDE in regard to their
likelihood and potential impact.

#### Output {#scroll-bookmark-27}

List of (analysed) risks including impact and likelihood

### REQ_RA 1.3 {#scroll-bookmark-28}

#### General {#scroll-bookmark-29}

After the risk have been analyzed, the manufacturer needs to evaluate if
the analyzed risks have to be treated or can be accepted.

If the risks have been analysed according to RE_RA 1.2.0 this activity
consist of checking the risks against the acceptance criteria. In this
guideline this process is handled by looking up the severity of a risk
based on the impact and likelihood of the risk in the acceptance
criteria table in TODO_REF.

#### Rationale on Acceptance {#scroll-bookmark-30}

It is generally possible to include additional parameters in the
acceptance criteria and to define risk acceptance levels for different
use cases. It might be useful to establish risk acceptance level between
usage scenarios, e.g. consumer, business, government to handle multiple
scenarios with one set of identified risk and for easier communication
of the intended use of the product.

This approach is not used in order to keep the risk assessment flexible
and generally applicable. Conceptually there is no difference as every
additional parameter used to evaluate the risk acceptance can be reduced
to impact and likelihood.

#### Input {#scroll-bookmark-31}

-   List of analysed risks

-   Acceptance criteria

#### Requirement {#scroll-bookmark-32}

-   The manufacturer MUST evaluate the analysed risks of the PwDE
    against the acceptance criteria.

#### Output {#scroll-bookmark-33}

-   List of (evaluated risk), which have to be treated or have been
    accepted

## REQ_RA 2 Risk Treatment {#scroll-bookmark-34}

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

### REQ_RA 2.1 {#scroll-bookmark-35}

#### General {#scroll-bookmark-36}

The manufacturer has to meet the applicable requirements of Annex I Part
I 2 on the basis of the cybersecurity risk assessment. This requires an
initial selection of the corresponding requirements based on the risks
to be treated. If a risk can not be effectively treated by the
manufacturer on his one, risk sharing can be used.

Generally, the risk treatment can initially be performed independent of
the essential cybersecurity requirements set out in Annex I Part I 2 as
a product has to ensure an appropriate level of cybersecurity based on
the risks according to Annex I Part I 1. Nevertheless the PwDE has to
fulfill the applicable essential requirements to be compliant with the
CRA.

#### Input {#scroll-bookmark-37}

-   *List of evaluated risk, which have to be treated*

-   *Essential cybersecurity requirements of Annex I Part I*

#### Requirement {#scroll-bookmark-38}

-   *The manufacturer MUST select applicable essential cybersecurity
    requirements of Annex I Part I and corresponding appropriate
    controls to treat the evaluated risks and to reduce them to an
    acceptable risk and include the selected controls in the design of
    the product.*

-   *If the manufacturer is not able to effectively lower a risk on his
    own he MAY also share selected risks with the manufacturer of an
    integrated component, the provider of a third-party RDPS or the user
    to reduce the risk to a acceptable level*

#### Output {#scroll-bookmark-39}

-   *List of selected controls and associated risks to be included in
    the design of the product*

-   *List of selected risks to share*

### REQ_RA 2.2 {#scroll-bookmark-40}

#### General {#scroll-bookmark-41}

*If the manufacturer is not able to effectively lower the risk on his
own he can use risk sharing to reduce the risk to a acceptable level.
The term risk transfer can be used synonymously, but will be avoided as
it is generally not possible to transfer a risk completely to a
third-party. At a minimum the manufacturer is required to exercise and
demonstrate due diligence when integrating third party software or
hardware components into the PwDE according to CRA Article 13 Part 5.

RDPS are not regarded components as in this guideline, as this will entail other obligations not fitting for RDPS. Nevertheless the risk sharing for components should also be used with RDPS as otherwise the manufacturer will not be able to the risks associated with RDPS under its responsibility in a transparent manner.

*Generally there a several way to share risk, depending on the other party:*

-   *Sharing through compliance (with CRA): If the third-party component
    or RDPS is subject to the CRA, the manufacturer can share risks if
    the intended purpose and foreseeable use as well as the associated
    handled risks of the component are sufficient for the integration in
    the PwDE. Other legislation with regard to cyber security, may also
    be suitable for risk sharing.*

-   *Sharing through contract: If no regulation ensures that the shared
    risk are handled by the other party, the manufacturer can enforce
    the appropriate handling of risks by establishing a contract with
    the third-party manufacturer of the component or provider of the
    RDPS to meet the requirements of the CRA. This approach can be
    combined with existing contractual frameworks like service level
    agreements, underpinning contracts or data processing agreements.*

-   *Sharing through guidance: Risks can also be shared with the user by
    providing sufficient guidance for setting up and maintaining the
    product. In this case the manufacturer has to take into account the
    capabilities of the user and the infrastructure of the user. This
    can only be done if the shared risk meets the foreseeable
    expectations of the user, as the user is neither legally nor
    contractually obliged to share the risk. A common expectation for
    the end consumer context is that the PwDE is secure by default and
    the secure configuration and operation of the PwDE needs minimal
    user interaction. For other cases assuming a professional integrator
    or administrator more risks might be transferred if within the
    expectation of the user. This also includes providing PwDE 
    integration for integration in other PwDEs*




It is also be possible to extend risk sharing through sveral steps of the supply chain, e.g. if the product integrates a third-party software using a third party RDPS which has to be explicitly enabled and agreed upon by the user in the third-party software, the manufacturer of the third-party application is able to perform risk-sharing directly with the user independent of the integrating manufacturer. This way the integrating manufacturer has to exercise due dilligence when integrating the third-party sofware, but the usage of the third-party RDPS is purely between the user and the third-party RDPS provider.

*Financial risk sharing in the context of an insurance for cyber
security related incident can also be additionally applied, but is
generally not a valid approach to meet cyber security requirements.*

*Note: The sharing of risks with free open source software (FOSS) is
uncommon, as these software projects often neither have the capacity,
resources and legal obligations to meet the requirements of the CRA. If
the manufacturer is not able to treat the risk in relation to a FOSS
component appropriately, he may rely on a third party acting as an
open-source software steward providing (payed) support for the
component. This will benefit the development of FOSS and can be a way to
make FOSS viable for commercial usage*

#### Input {#scroll-bookmark-42}

-   *List of selected risks to share*

#### Requirement {#scroll-bookmark-43}

-   *If sharing risks with a third-party component or third-party RDPS,
    the manufacturer MUST exercise due diligence by ensuring that the
    manufacturer of the integrated component or provider of the used
    RDPS is legally obliged, contractually required or otherwise able
    and willing to treat the risk accordingly.*

-   *If sharing the risk with the user, the manufacturer MUST provide
    appropriate guidance documenting the obligations of the user. See
    user documentation TODO_REF*

-   *If sharing the risk with the user, the manufacturer MUST NOT share
    risks with the user which not meet the foreseeable expectations of
    the user.*

#### Output {#scroll-bookmark-44}

-   *List of shared risks including the actions taken by the
    manufacturer to share the risks*

### REQ_RA 2.3 {#scroll-bookmark-45}

#### General {#scroll-bookmark-46}

The selected controls which were incorporated into the product design
have to be implemented accordingly to be effective. This includes all
measures necessary to perform the development and production according
to the design of the product as well as the verification that the design
is effective against the assessed risks and the implementation correct
according to specification. The verification is part of the conformity
assessment required for the CRA and depends on the used module
(TODO_REF) and the associated risk of the implemented control.

The verification of effectiveness should at least be done on a
conceptual level supported by a development process showing that the
manufacturer develops and produces the PwDE correctly following the
design. Generally higher risks might require additional or in depth
verification.

#### Input {#scroll-bookmark-47}

-   List of selected controls and associated risks to be included in the
    design of the PwDE**

#### Requirement {#scroll-bookmark-48}

-   **The manufacturer MUST implement the selected controls and verify
    their effectiveness and correctness, in accordance with the
    associated risk.* *

#### Output {#scroll-bookmark-49}

-   List of implemented controls and performed verification

## REQ_RA 3 Documentation of the risk assessment {#scroll-bookmark-50}

### General {#scroll-bookmark-51}

Following Article 13 Number 3 & 4 the cybersecurity risk assessment
shall be documented and included in the technical documentation required
pursuant to Article 31 and Annex VII.

Besides that, the documentation of the risk assessment is in the
interest of the manufacturer as a well structured and comprehensive
documentation can be reused as basis for an update of the risk
assessment. The usage of tools or templates for the documentation of the
risk assessment is advisable.

An example for a documented risk assessment for a smart camera is
supplied and can be reused as template.

### Input {#scroll-bookmark-52}

-   Risk Context

-   Evaluated Risks

-   Implemented Controls

-   Applicable Essential Requirements

### Requirement {#scroll-bookmark-53}

The manufacturer MUST document the results of the risk assessment in a
comprehensive manner. This includes the risk context, the evaluated
risks including the corresponding implemented controls and shared risks
as well as the applicable essential requirements.

### Output {#scroll-bookmark-54}

-   Documentation of the risk assessment

## REQ_RA 4 Update Risk Assessment {#scroll-bookmark-55}

### General {#scroll-bookmark-56}

The cybersecurity risk assessment has to be updated as appropriate
during a defined support period according to Article 13 Number 3. An
update is appropriate every time the existing risk assessment gets
deprecated by an external or internal change in the threat context. This
is at least the case in the following events:

-   Update to the product with security implications

-   New vulnerability becomes known

-   New threat become known, e.g. new attack methods with potential
    impact on the product

Additionally, as not all relevant events can be monitored in all cases
it is generally advisable to update the risk assessment in regular
intervals.

### Input {#scroll-bookmark-57}

-   Risk Assessment

-   Optional: Event influencing the risk context

### Requirement {#scroll-bookmark-58}

The manufacturer MUST update the risk assessment (TODO REF) when the
risk context is changed and treat new unaccepted risks accordingly.

### Output {#scroll-bookmark-59}

-   Updated risk assessment

# Impact Criteria {#scroll-bookmark-60}

The impact of an incident is primarily dependent on the adverse affected
assets. To estimate the potential impact of an incident the following
scale will be used:

**Impact:**

1 - Negligible consequences

2 - Minor consequences

3 - Moderate consequences

4 - Major consequences

5 - Catastrophic consequences

The impact is estimated by selecting the base impact from the impact
criteria in Table X based on the affected assets and the type of loss.
The base impact might not be representative based on the existing risk
scenario, depending on the amount of affected Assets, in case of long
time impact or other additional factors. In this case an Amplifier can
be used, which will be justified based on the risk scenario.

Impact = BaseImpact + Amplifier

  ------------------------------------------------------ ------------------------ ------------- -----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
  Asset                                                  Loss of                  Base Impact   Rationale
  PII of the User                                        Confidentiality          3             Loss of confidentiality of PII has a moderate impact on the user, as the PII may be used in a adverse manner against the user
  PII of the User                                        Integrity                3             Loss of integrity of PII has a moderate impact on the user, as this might result of the PII becoming unusable
  PII of the User                                        Availability             2             Loss of availability of PII has a minor impact on the user, as are PII short term loss availability is mostly manageable. Note: If the long term loss of availability of PII is a major concern, this can be added with an Amplifier.
  Security Parameters                                    Confidentiality          4             Loss of confidentiality of security parameters has a major impact, as the security parameter may be used to obtain or otherwise influence assets handled by the PwDE. In addition to the potential access to assets security parameters may be used to compromise the PwDE and use it for further malicious activities.
  Security Parameters                                    Integrity                4             Loss of integrity of security parameters has a major impact, as the security parameter may be modified to brake existing controls and gain access to assets handled by the PwDE. In addition to the potential access to assets security parameters may be modified to compromise the PwDE and use it for further malicious activities.
  Security Parameters                                    Availability             2             Loss of availability of security parameters has a minor impact, as short term loss of availability is mostly manageable, if this does not also include an impact on confidentiality or integrity of other assets. Note: If the long term loss of availability of security parameters is a major concern, an amplifier should be used.
  Security Relevant Log Data                             Confidentiality          2             Loss of confidentiality of security relevant log data has a minor impact, as long as the logs don\'t contain PII or security parameters.
  Security Relevant Log Data                             Integrity                4             Loss of integrity of security relevant log data has a major impact on the user, as the unauthorized modification of security relevant log data might be used to hide data related to incidents and hinder their resolution.
  Security Relevant Log Data                             Availability             2             Loss of availability of security relevant log data has a minor impact, as short term loss of availability is mostly manageable, if this does not also include an impact on confidentiality or integrity of other assets. Note: If the long term loss of availability of security relevant log data is a major concern, an amplifier should be used.
  Safety relevant functions with impact on health        Availability/Integrity   4             Loss of availability/integrity of safety relevant functions with impact on health has a major impact, as this might have and adverse effect on health and life of a person.
  Security relevant functions with impact on a network   Availability/Integrity   3             Loss of availability/integrity of security relevant functions with impact on network assets has a moderate base impact, as this might expose the assets of a network. Note: Depending on the estimated size of the affected network and the quality/amount of affected assets an amplifier should be used.
  ------------------------------------------------------ ------------------------ ------------- -----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------

# Likelihood Criteria {#scroll-bookmark-61}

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
intelligence. For a simple approach, the guideline in this technical
guideline will calculate a likelihood indicator for incidents based on
attacks by a malicious actor.

  Indicator                 Rationale
  ------------------------- --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
  Motivation (Impact)       Generally the impact of an incident correlates with the interest of potential attacker, higher impact equals higher attacker motivation the higher the likelihood.
  Possible Attack Vectors   Communicative capabilities and other potential attack vectors increase the likelihood for an attack
  Access Restriction        Access restrictions have an impact on the number of potential attackers and the possible attack windows, lessening the likelihood of a successfull attack.
  User capabilities         Unskilled users have a higher likelihood to handle the product incorrectly or are more vulnerable too social engineering attacks. This indicator is only used, if the treatment of a risk depends on a user.
  Attacker potential        Successful attacks requiring a higher attacker potential are less likely too occur.

The likelihood is estimated using the following formula:

likelihood = round(1 + impact \* potential attack vector \* access
restriction \* user capability \* attacker potential) \* 4)

using the impact, attacker potential, potential attack vector and user
capability factors as defined below.

**Motivation (Impact)**

  Value   Rationale               Base   Factor
  ------- ----------------------- ------ --------
  1       Negligible motivation   0%     0%
  2       Low motivation          10%    38%
  3       Moderate motivation     40%    73%
  4       High motivation         70%    89%
  5       Very high motivation    100%   100%

**Potential Attack Vector**

  Value              Rationale                                                                                                                     Base   Factor
  ------------------ ----------------------------------------------------------------------------------------------------------------------------- ------ --------
  Physical           The PwDE can be attacked by physical manipulation. In case of software products this entails a manipulation of the software   10%    38%
  Local              The attack can be performed via local interfaces or by using local software interfaces, e.g inter process communication       20%    55%
  Adjacent network   The attack can be performed by accessing/compromising an adjacent network, e.g. bluetooth, nfc, wifi or a local IP subnet.    50%    80%
  Network            The attack can be performed remotely from one ore more network hoops away.                                                    100%   100%

**Access Restrictions**

  Value               Rationale                                                                                                                                                                                                                                                Base   Factor
  ------------------- -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- ------ --------
  Restricted          The access to the PwDE is restricted, only a group of known people have access to the PwDE.                                                                                                                                                              10%    42%
  Public Restricted   Public access is intended or unavoidable, but the PwDE is normally supervised by an authorized person. The window for an attack is generally limited.                                                                                                    20%    58%
  Movable             Public access is intended or unavoidable, but the PwDE is normally supervised by an authorized person. The PwDE is movable and can be removed by an attacker. The window for an attack is generally limited, but can be extended by moving the object.   50%    81%
  Non Restricted      No particular access restriction, there is no limitation on potential attacker and attack window. This also applies if the local access is restricted, but the attack can be executed without local access.                                              100%   100%

**User Capability**

  Value              Rationale                                                                                                                                                                                                             Base   Factor
  ------------------ --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- ------ --------
  Non-user-related   User Capabilities have no impact on the likelihood of an incident                                                                                                                                                     100%   100%
  Skilled            A skilled user, e.g. an IT professional, is not likely to exposed the product unnecessarily through insufficient handling and configuration and is able to enhance the security of the PwDE using his own expertise   20%    58%
  Instructed         An instructed user, e.g. a craftsman or IT security savvy user who read the manual, is is not likely to exposed the product unnecessarily through insufficient handling and configuration                             50%    81%
  Layman             A not particular skilled user, is likely to exposed the product unnecessarily through insufficient handling and configuration                                                                                         100%   100%

**Attacker potential**

  Value        Rationale                                                                                                                  Base   Factor
  ------------ -------------------------------------------------------------------------------------------------------------------------- ------ --------
  Irrelevant   The attacker potential is irrelevant for the likelihood of an incident.                                                    100%   100%
  Expert       Highly capable, motivated attacker with advanced means, extensive resources, and deep knowledge of the PwDE                10%    38%
  Proficient   Intentional attacker with sophisticated means, moderate resources, specific knowledge, moderate motivation                 30%    65%
  Layman       Intentional attacker with simple means, low resources, general (non-specialized) skills, low motivation (Script Kiddies)   100%   100%

**Note on mathematical interpretation:**

As stated before the mathematical precise calculation of impact and
especially likelihood is not particular feasible. The \"calculated\"
likelihood is just an indicator used to simplify risk the analysis and
is not perfect. It is always possible to deviate from the calculated
likelihood using a rationale based on experience and threat
intelligence.

Instead of the formula the likelihood criteria can also be expressed
with a lookup table mapping likelihood indicators to likelihood. This
approach was not used as it will get increasingly confusing with
additional parameters.

The factors used for the formula are derived the following approach:

-   The fixed factors 1 and 4 are based on the number of the target
    scale 1 to 5.

-   For every indicator a likelihood factor is estimated using a value
    x\>=0 and x\<=1. The factor is calculated based on estimated base
    percentages b and f =(number of factors)\^2 following thew formula
    factor = Log_f( (b\*(f-1))+1). This is done in order to compensate
    the multiplication used in the calculation of the risk indicator.

-   The factor 1 has no effect on the calculation and can also be used
    if a value has no impact on the calculation, e.g. Value
    \"Non-user-related\" for User Capabilities. Every lower factor has a
    beneficial on the likelihood.

# Acceptance Criteria {#scroll-bookmark-62}

A risk can be classified based on its likelihood and potential impact.
The following scale will be used**:**

**Risk Classification:**

1 - Very Low

2 - Low

3 - Moderate

4 - High

5 - Very high

**Acceptance Rule:**

Every Low and Very Low Risk can be accepted, every other risk has to be
treated.

  Likelihood - / Impact \|   1   2   3   4   5
  -------------------------- --- --- --- --- -----
  1                          1   1   1   2   2/3
  2                          1   1   2   3   3
  3                          2   2   3   3   4
  4                          3   3   4   4   5
  5                          4   5   5   5   5

# Threat Catalogue {#scroll-bookmark-63}

  ------------------------ ----------------------------------------- ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
  Threats Category         Threat                                    Description
  \*                       ExploitableVulnerability                  Exploitation of existing Vulnerabilities
  \*                       ExploitableDefaultConfiguration           Exploitation of an insecure \"default\" configuration. Default means the initial baseline configuration, which is established after the correct setup of the product following the user documentation (TODO_REF)
  \*                       ExploitableMisconfiguration               Exploitation of an insecure user configuration.
  Spoofing                 UnauthorizedUser                          Successful spoofing of an authorized user by a malicious user
  Spoofing                 UnauthorizedUpdate                        Successful spoofing of an authorized update (or software in general) forcing the product to install malicious software
  Spoofing                 UnauthorizedRDPS                          Successful spoofing of an authorized RDPS forcing the product to interact with a malicious RDPS
  Spoofing                 UnauthorizedNetwork                       Successful spoofing of an authorized network forcing the product to interact with a malicious network
  Tampering                Hardware                                  Tampering with the hardware of the PwDE
  Tampering                Software                                  Tampering with the software (not part of the firmware) of the PwDE
  Tampering                Firmware                                  Tampering with the firmware of the PwDE
  Tampering                StoredDataAssets                          Tampering with data stored on the PwDE
  Tampering                DataAssetInTransit                        Tampering with data in transit
  Tampering                StoredSecurityDataAssets                  Tampering with security relevant data stored on the PwDE
  Tampering                SecurityDataAssetInTransit                Tampering with security relevant data in transit
  Tampering                LogData                                   Tampering with LogData
  Repuditation             InsufficientLogs                          Loss of repuditation because of insufficent logs
  Information disclosure   StoredDataAssets                          Information disclosure of data stored on the PwDE
  Information disclosure   DataAssetsInTransit                       Information disclosure of data in transit
  Information disclosure   StoredSecurityDataAssets                  Information disclosure of security relevant data stored on the PwDE
  Information disclosure   ConfidentialSecurityDataAssetsInTransit   Information disclosure of security relevant data in transit
  DenialOfService          RDPS                                      Loss of availabiltiy oF the RDPS
  DenialOfService          PwDE                                      Loss of availabiltiy oF the central components of the PwDE
  DenialOfService          InstallationUpdate                        
  ElevationOfPrivilege     LocalUser                                 
  ElevationOfPrivilege     RDPSUser                                  
  ------------------------ ----------------------------------------- ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
