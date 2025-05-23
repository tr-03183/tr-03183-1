This Technical Guideline is intended to be used for a self-assessment by
the manufacturer or by a third party on behalf of the manufacturer. The
following explanations and assessment procedures have to be taken into
account when performing the assessment.

# PwDE {#scroll-bookmark-2}

The conformity assessment is performed on a single instance of the
product (with digital elements), the Target of Evaluation (TOE). The TOE
includes all parts of the product and their remote data processing
solutions, which are part of the product at the time of assessment.

# Time of assessment {#scroll-bookmark-3}

All requirements set out in this Technical Guideline have to be met by
the TOE for its whole intended lifetime.

As it cannot be avoided that the TOE is modified to an insecure state by
the user, only the state after the initial configuration following the
recommendations in the user's manual and (potentially) update to the
newest version are relevant for the assessment. This state can be
achieved by executing the following steps:

-   Obtaining a new product or resetting the product to its original
    state, e.g. factory reset or new installation.

-   Start up of the product and initial setup following the
    recommendations in the user's manual.

-   Preforming an update to the newest software version, if not
    performed during the initial setup.

# Requirement structure {#scroll-bookmark-4}

Each requirement consists of the following parts:

-   **Input (Activity only):** Expected input for manufacturer
    activities

-   **Risk scenario (Optional):** Risk-based scenario under which the
    requirement is applicable

-   **Requirement/Recommendation:** has to be met by the TOE. Those
    statements can be recommended or mandatory, as indicated by the
    corresponding modal verbs MUST and SHOULD.

-   **Output (Activity only):** Expected output for manufacturer
    activities

-   **Assessment criteria (Optional):** Units and criteria that need to
    be applied to perform the assessment for this Technical Guideline.
    Depending on the associated risks several assessment criteria might
    be provided.

# Assessment Procedure {#scroll-bookmark-5}

This section specifies an assessment procedure on how to assess that the
security requirements and recommendations stated in this Technical
Guideline are met. For reproducibility and consistency every has to be
documented by the evaluator according to section TODO_REF. The evaluator
applies the following order for each requirement and recommendation:

1.  Check the risk scenario, to see if the requirement or recommendation
    is applicable. If that is the case or no condition is given, move on
    to the next assessment step. If the risk scenario does not apply,
    mark the requirement as "N/A", document the decision and move on to
    the next requirement/recommendation.

2.  If no assessment criteria are given, the fulfillment of the
    requirement as well as the the correctness of a potential output has
    to be evaluated at least on a conceptual level, e.g. by checking
    public or internal product documentation. Conceptual assessments may
    also include the inspection of configuration files or source code,
    if no separate documentation is available.

3.  If no assessment criteria are given, Perform each step of the
    assessment criteria, evaluate the result and mark the requirement or
    recommendation as \"PASS\" or "FAIL". A requirement or
    recommendation is marked as "PASS" if all assessment steps are
    performed successfully, otherwise FAIL. The execution of an
    assessment step often includes an evaluation indicated by "assess
    that/if/whether". Only if this evaluation is positive, the
    assessment step can be completed successfully. Generally, it is
    assumed that the assessment is at least performed on a conceptual
    level. If explicitly required by the assessment criteria, a
    functional assessment has to be performed, i.e. an assessment of the
    TOE's real behavior, an audit or retrospective inspection of an
    implemented process.

The assessment is preferably integrated into the development processes
and continuous quality assurance processes, if possible in an automated
matter.

The assessment step might include one of the following terms, which have
to be interpreted by the evaluator:

**Check:** Generate a result by a simple comparison

**Assess:** Generate a result by analysis using evaluator expertise

**Best practice:** The requirement has to be implemented according to
what is considered state of the art for a specific use case. This
expression is mostly used in conjunction with cryptography. For best
practice cryptography common and well-known cryptography recommendations
MUST be used, e.g. BSI TR-02102, SOG-IS Agreed Cryptographic Mechanisms
or comparable standards.

-   **Without undue delay:** The action required has to be performed as
    soon as possible. The evaluator MUST assess whether the requested
    action was performed in a time not substantially longer than
    necessary for the specific scenario. For comparison, other similar
    real-life scenarios MAY be used. When in doubt the evaluator MAY
    request additional information from the manufacturer, to justify any
    delays and ascertain that the manufacturer acted as soon as
    possible.

-   **Document and publish**: If a requirement states that something
    must be documented, this means that the manufacturer possesses a
    record which is not necessarily available for public access. Publish
    means that something is documented and available for public access.

The overall verdict "PASS" is given if all applicable mandatory (MUST)
requirements are marked as "PASS" and all applicable recommendations
(SHOULD) are either marked as:

-   "PASS" or

.
