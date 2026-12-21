import 'dotenv/config';
import { createClient } from '@supabase/supabase-js';

const plans = {
  'SE-01': [
    {
      focus: 'Software engineering applies systematic engineering methods to software whose scale, users, and lifetime make ad hoc coding unreliable. Professional practice combines technical decisions with communication, ethical responsibility, and evidence of quality.',
      concepts: ['A software product includes executable code, configuration, data, documentation, and operational procedures.', 'Professional responsibility includes protecting users, respecting privacy, communicating limitations, and maintaining work after release.'],
      example: 'A university registration service must handle peak enrolment, protect student records, explain failures clearly, and remain maintainable after its original developers graduate.',
      workflow: 'Clarify the need and affected stakeholders; define measurable quality goals; design and build in reviewable increments; test the result; document operation and ownership.',
      pitfall: 'Treating software engineering as programming alone ignores requirements, deployment, support, and the consequences of defects.',
      check: 'Which non-code responsibilities would matter when maintaining a student registration system, and why?'
    },
    {
      focus: 'Requirements engineering discovers, analyzes, documents, validates, and manages what a system must do and the constraints under which it must operate. Stakeholder analysis helps expose conflicting needs before they become expensive design changes.',
      concepts: ['Functional requirements describe observable services or behavior; non-functional requirements set measurable qualities such as latency, privacy, availability, or usability.', 'A stakeholder has an interest in, influence over, or exposure to the system; requirements should be traceable to stakeholder goals.'],
      example: 'For a campus timetable, students need conflict-free schedules while administrators need room-capacity rules; interviews and prototypes reveal both needs and their trade-offs.',
      workflow: 'Identify stakeholder groups; elicit needs with interviews and observation; write testable requirements; prioritize conflicts; validate with representative users; track approved changes.',
      pitfall: 'Statements such as “the system should be fast” are not verifiable until the workload and acceptable response time are specified.',
      check: 'Rewrite “search should be quick” as a measurable non-functional requirement.'
    },
    {
      focus: 'The software development life cycle organizes work from problem discovery through operation and retirement. Process models differ in how they handle feedback, risk, planning, and the timing of working software.',
      concepts: ['Waterfall sequences defined phases and can suit stable, regulated scopes; iterative and agile approaches revisit requirements through short feedback cycles.', 'A risk-driven spiral model repeatedly identifies major risks, evaluates alternatives, and plans the next development cycle.'],
      example: 'A small student mobile app can release a usable timetable early and refine it from feedback, while safety-critical medical software needs formal evidence and controlled approvals.',
      workflow: 'Choose a lifecycle based on uncertainty and risk; define review points; deliver testable increments; collect stakeholder feedback; revise plans as evidence changes.',
      pitfall: 'Selecting a process because it is fashionable rather than matching it to project uncertainty and regulatory needs.',
      check: 'How does frequent user feedback change the way an iterative project handles requirements?'
    },
    {
      focus: 'Software architecture describes a system’s major components, their responsibilities, interfaces, and deployment relationships. Design principles help keep those boundaries understandable as the system grows.',
      concepts: ['Separation of concerns limits how many reasons a component has to change; high cohesion keeps related responsibilities together.', 'Loose coupling reduces assumptions between components, while explicit interfaces make dependencies testable and replaceable.'],
      example: 'A learning platform can separate course catalogue, assessment, and identity services so that a quiz change does not require rewriting course browsing.',
      workflow: 'List quality attributes; identify high-risk boundaries; sketch components and data flows; review dependencies; prototype the hardest interaction; record trade-offs.',
      pitfall: 'Choosing a complex distributed architecture before there is evidence that independent scaling or deployment is needed.',
      check: 'Which boundary would isolate quiz scoring from course content, and what interface should it expose?'
    },
    {
      focus: 'Object-oriented software engineering models a problem using objects that combine state and behavior. Good object models express domain rules without making every class depend on implementation details.',
      concepts: ['Encapsulation protects invariants by controlling how an object’s state changes; abstraction exposes useful behavior while hiding irrelevant detail.', 'Inheritance represents a genuine substitutable “is-a” relationship; composition builds behavior by collaborating with smaller objects.'],
      example: 'A library system can model a loan with due date and renewal rules, while a notification service is composed into workflows rather than inherited by every domain class.',
      workflow: 'Identify domain concepts and invariants; assign each responsibility to an owner; define narrow interfaces; model collaborations; test behavior at object boundaries.',
      pitfall: 'Creating deep inheritance trees for code reuse can make changes ripple through unrelated subclasses.',
      check: 'Why might composition be safer than inheritance for adding email notifications to several services?'
    },
    {
      focus: 'Design patterns are named, reusable ways to organize collaboration between objects for a recurring design problem. A pattern is a vocabulary and trade-off, not code that should be applied automatically.',
      concepts: ['Strategy encapsulates interchangeable algorithms behind one interface; Observer notifies subscribers when a subject’s state changes.', 'Factory patterns centralize object creation when construction varies; Adapter translates one interface into another.'],
      example: 'A payment module can use Strategy to choose a configured payment provider, while an Adapter shields the rest of the application from provider-specific APIs.',
      workflow: 'Describe the design pressure; consider a simple direct solution first; select a pattern only if it clarifies variation or dependency; test the resulting collaboration.',
      pitfall: 'Adding patterns for prestige creates extra classes and indirection without reducing a real source of change.',
      check: 'Which pattern would allow sorting strategies to change without rewriting the code that uses them?'
    },
    {
      focus: 'Software project management coordinates scope, schedule, people, risk, quality, and communication so that a useful product can be delivered predictably. Estimates are hypotheses that should improve as the team learns.',
      concepts: ['A work breakdown decomposes outcomes into manageable deliverables; a dependency network reveals which tasks constrain the schedule.', 'Risk exposure combines likelihood and impact, helping teams prioritize mitigation rather than merely listing concerns.'],
      example: 'For a semester project, a team reserves time for integration and user testing instead of assigning the entire schedule to feature coding.',
      workflow: 'Agree on outcomes and constraints; break work into deliverables; estimate with uncertainty; track dependencies and risks; review progress and adjust scope openly.',
      pitfall: 'Treating an estimate as a promise despite new evidence, changing requirements, or underestimated integration effort.',
      check: 'Why should a project plan include contingency for integration and validation?'
    },
    {
      focus: 'Software configuration management controls how source code, requirements, builds, and releases change over time. Version control provides history and collaboration, while release practices make a specific build reproducible.',
      concepts: ['A commit records a reviewable change; branches isolate work but should be integrated before divergence becomes difficult to resolve.', 'A release tag and build manifest identify the source revision and dependencies used to produce a deployed artifact.'],
      example: 'When a production defect appears, a team can identify the release tag, compare its changes, reproduce the build, and prepare a reviewed fix.',
      workflow: 'Commit focused changes; review before merge; automate tests; tag releases; retain build and configuration metadata; document rollback steps.',
      pitfall: 'Editing production files directly or relying on undocumented local build settings makes a release difficult to reproduce.',
      check: 'What information would you need to rebuild the exact version currently running in production?'
    },
    {
      focus: 'Software testing checks behavior against expectations at multiple levels, from individual functions to complete user workflows. A test strategy balances fast feedback with confidence in integrated behavior.',
      concepts: ['Unit tests isolate small behavior; integration tests examine component boundaries; system and acceptance tests exercise end-to-end requirements.', 'Boundary-value and equivalence-partition techniques select useful cases without testing every possible input.'],
      example: 'For a grade calculator, test empty submissions, scores at 0 and 100, a passing threshold exactly, invalid input, and persistence after refresh.',
      workflow: 'Derive cases from requirements and risks; include normal, boundary, and failure paths; automate repeatable checks; investigate failures; keep tests maintainable.',
      pitfall: 'A high test count is not evidence of coverage if tests assert implementation details and miss user-visible requirements.',
      check: 'Which boundary cases should be tested for an assessment with an 80% pass threshold?'
    },
    {
      focus: 'Software quality assurance builds confidence that both the development process and product meet agreed standards. Quality is multidimensional and must be measured against the needs of the system’s users.',
      concepts: ['Verification asks whether work products satisfy their specifications; validation asks whether the delivered system solves the users’ real problem.', 'Reviews, static analysis, testing, audits, and operational measures find different classes of defect and complement one another.'],
      example: 'A course portal may pass functional checks but still fail its quality goals if keyboard users cannot complete an assessment.',
      workflow: 'Define quality attributes and acceptance measures; select prevention and detection activities; collect evidence; review trends; correct root causes.',
      pitfall: 'Equating quality assurance with final-stage testing leaves process defects undiscovered until they are costly to fix.',
      check: 'Give one example of verification and one of validation for a course enrolment feature.'
    },
    {
      focus: 'Software maintenance changes a released system to correct defects, adapt to its environment, improve performance, or prevent future problems. Evolution is continuous because user needs, dependencies, and platforms change.',
      concepts: ['Corrective maintenance fixes observed faults; adaptive maintenance responds to environmental change; perfective maintenance improves capabilities; preventive maintenance reduces future risk.', 'Change impact analysis traces dependencies and tests likely to be affected before a modification is released.'],
      example: 'A payment service must update its integration after a provider retires an API while preserving existing transaction records and rollback capability.',
      workflow: 'Reproduce the issue; inspect history and dependencies; assess impact; implement a focused change; run regression tests; deploy and monitor.',
      pitfall: 'Applying a quick patch without regression testing can fix one path while breaking existing behavior elsewhere.',
      check: 'Classify an operating-system compatibility update as corrective, adaptive, perfective, or preventive maintenance.'
    },
    {
      focus: 'DevOps joins development and operations through shared ownership, automation, and fast feedback. Continuous integration validates each change; continuous delivery keeps releases deployable, while deployment automation controls exposure.',
      concepts: ['A CI pipeline builds and tests integrated changes consistently; a CD pipeline packages and promotes a verified artifact through environments.', 'Infrastructure as code makes environment configuration reviewable; monitoring and rollback reduce the impact of faulty releases.'],
      example: 'A small web team can run automated tests on each merge, deploy to staging, and release to a limited cohort before general availability.',
      workflow: 'Version code and configuration; automate build and tests; promote the same artifact; observe service indicators; roll back safely when release goals fail.',
      pitfall: 'Automating deployment without tests, access controls, or recovery procedures only makes unsafe releases faster.',
      check: 'How is continuous delivery different from automatically deploying every change to all users?'
    },
    {
      focus: 'Secure software engineering treats security as a lifecycle quality attribute, not a final scan. Threat analysis, secure defaults, and verification reduce the chance that design or implementation choices expose users.',
      concepts: ['Threat modeling identifies assets, trust boundaries, attacker goals, and mitigations before implementation.', 'Least privilege limits the damage of a compromised component; defense in depth avoids relying on one control.'],
      example: 'A course application should authorize access to a student’s results on the server, rather than trusting a hidden button or client-supplied student ID.',
      workflow: 'Classify data; map trust boundaries; identify threats; choose controls; review and test authorization; monitor and patch deployed dependencies.',
      pitfall: 'Relying only on input validation or client-side checks leaves other entry points unprotected.',
      check: 'Why must authorization be checked by the server even when the interface hides restricted actions?'
    },
    {
      focus: 'Human-computer interaction studies how people understand and use interactive systems. Accessibility ensures people with different sensory, motor, and cognitive abilities can perceive, operate, and understand the interface.',
      concepts: ['Feedback and consistency help users form a reliable mental model; affordances and clear error recovery make actions understandable.', 'Semantic structure, keyboard operation, contrast, captions, and accessible names support assistive technologies and diverse interaction needs.'],
      example: 'A quiz should expose each question and option to a screen reader, allow keyboard selection, and explain validation errors without relying on color alone.',
      workflow: 'Study representative users and tasks; prototype interaction; test with keyboard and assistive technologies; measure task success; iterate on barriers.',
      pitfall: 'Treating accessibility as a visual polish step misses structural barriers that prevent task completion.',
      check: 'How can a quiz communicate an incorrect answer without depending only on red coloring?'
    },
    {
      focus: 'A software capstone connects requirements, architecture, implementation, testing, deployment, and professional communication into one defensible engineering outcome. A case study should explain evidence and limitations, not just demonstrate features.',
      concepts: ['Traceability links a stakeholder need to design decisions, implementation, and test evidence.', 'A post-project review compares expected and observed outcomes, records trade-offs, and identifies realistic future work.'],
      example: 'For a library booking prototype, the team presents stakeholder goals, architecture, test results, accessibility checks, known risks, and a measured demonstration.',
      workflow: 'Select a bounded problem; validate needs; build a vertical slice; test against acceptance criteria; document decisions; present results and limitations.',
      pitfall: 'A polished demo is not proof of quality if data handling, failure cases, or evaluation evidence are omitted.',
      check: 'Which artifacts would let a reviewer trace a user requirement to a passing test?'
    }
  ],
  'IT-101': [
    {
      focus: 'Information technology combines computing devices, software, networks, data, and people to create, process, store, and communicate information. A digital system has inputs, transformations, outputs, and controls.',
      concepts: ['Hardware performs physical processing and communication; software supplies instructions and rules; data represents facts that systems manipulate.', 'People and procedures determine how technology is configured, accessed, supported, and governed.'],
      example: 'A campus attendance system captures check-ins, validates course membership, stores records, and presents reports to authorized instructors.',
      workflow: 'Identify the information need; map devices, applications, users, and data flows; define controls; test normal and failure cases; support the system.',
      pitfall: 'Describing IT as computers alone overlooks data quality, network services, access rules, and the people who operate the system.',
      check: 'Trace one attendance record from its input device through storage to an authorized report.'
    },
    {
      focus: 'Computer hardware includes components that compute, store, connect, and present information. Peripheral devices extend a computer’s interaction with people and its environment.',
      concepts: ['The CPU executes instructions; RAM provides fast volatile workspace; persistent storage retains data when power is removed.', 'Input devices capture information, output devices present results, and bidirectional peripherals can do both.'],
      example: 'A digital classroom uses a keyboard and document camera for input, a CPU and memory for processing, an SSD for storage, and a projector for output.',
      workflow: 'Match device capability to workload; check interface and driver compatibility; consider power, capacity, reliability, and accessibility; test the complete setup.',
      pitfall: 'Confusing RAM with storage leads to incorrect expectations about whether files remain after shutdown.',
      check: 'Why does adding RAM not provide the same benefit as adding persistent storage?'
    },
    {
      focus: 'An operating system manages hardware resources and provides common services to applications. It coordinates processes, memory, files, devices, accounts, and system protection.',
      concepts: ['A process is a running program with allocated resources; scheduling shares CPU time among runnable processes.', 'Virtual memory gives processes a protected address space; file systems organize persistent data and permissions.'],
      example: 'When a browser downloads a file, the operating system schedules work, writes data through a file system, and enforces the user’s storage permissions.',
      workflow: 'Inspect resource usage; identify the responsible process or service; check logs and permissions; change one setting at a time; verify recovery.',
      pitfall: 'Force-ending system services without understanding dependencies can cause data loss or make the device unstable.',
      check: 'What does process isolation protect when two applications run on the same computer?'
    },
    {
      focus: 'Computer architecture explains how processors, memory, buses, and input/output devices cooperate to execute programs. The memory hierarchy balances speed, capacity, and cost.',
      concepts: ['The instruction cycle fetches, decodes, and executes operations; caches retain recently used data close to the processor.', 'Registers are very small and fast, RAM is larger but volatile, and secondary storage is persistent with higher access latency.'],
      example: 'A repeated loop over nearby array elements often benefits from cache locality because consecutive values can be fetched together.',
      workflow: 'Trace instruction and data movement; identify the memory level serving each access; relate workload locality to performance; measure before tuning.',
      pitfall: 'Assuming processor clock rate alone determines performance ignores memory delays, parallelism, and workload characteristics.',
      check: 'Why can sequential array access outperform repeatedly jumping to unrelated memory locations?'
    },
    {
      focus: 'Data storage ranges from files and relational databases to distributed object stores. Data management preserves meaning, integrity, availability, and appropriate access throughout a data lifecycle.',
      concepts: ['A relational table models records with defined columns and keys; constraints protect relationships and valid values.', 'Transactions group changes with atomicity and consistency; backups and retention policies support recovery and governance.'],
      example: 'An enrolment transaction should add a student-course relationship only if both records exist and the student is not already enrolled.',
      workflow: 'Classify data; choose a storage model; define keys and constraints; control access; back up; test restoration and retention rules.',
      pitfall: 'A backup that has never been restored in a test may not be usable when recovery is needed.',
      check: 'What database constraint prevents the same student from being enrolled in the same course twice?'
    },
    {
      focus: 'Computer networks move data between endpoints using layered protocols. Communication models define how local links, routing, transport, and application services fit together.',
      concepts: ['IP addressing identifies network interfaces and supports routing; TCP provides ordered reliable streams, while UDP offers datagrams with less transport overhead.', 'DNS maps human-readable names to records; switches forward local frames and routers connect different IP networks.'],
      example: 'Opening a course website requires name resolution, a route to the server, a transport connection, and an application request that returns page data.',
      workflow: 'Check physical or wireless link; verify address and gateway; resolve the service name; test transport reachability; inspect application-level response.',
      pitfall: 'A successful ping does not prove that a particular web service, port, or application is functioning.',
      check: 'Which network service translates a domain name into an address, and where does it fit in the request?'
    },
    {
      focus: 'Internet and web technologies connect clients and servers through standardized protocols and resource identifiers. A browser renders web documents and exchanges requests with application services.',
      concepts: ['HTTP defines requests and responses; HTTPS protects the connection with TLS and authenticates the server certificate.', 'HTML structures content, CSS controls presentation, and JavaScript adds client-side behavior; APIs expose application operations.'],
      example: 'A browser requests a course catalogue over HTTPS, receives structured data from an API, and renders course cards with accessible links.',
      workflow: 'Inspect the URL and DNS resolution; establish a secure connection; observe request method and response status; validate data and browser behavior.',
      pitfall: 'Treating a hidden client-side control as authorization is unsafe because users can send requests without the interface.',
      check: 'What does HTTPS protect, and what does it not prove about the correctness of a website?'
    },
    {
      focus: 'Cloud computing provides on-demand access to configurable computing resources, while virtualization allows multiple isolated environments to share physical infrastructure. Service models shift different responsibilities to the provider.',
      concepts: ['IaaS exposes virtual machines and networks; PaaS manages more of the runtime; SaaS delivers a complete hosted application.', 'A virtual machine emulates a full system; containers isolate processes while sharing the host kernel.'],
      example: 'A team can host a web application on managed application services while keeping a separate database with controlled network access and backups.',
      workflow: 'Classify workload and data; choose service and deployment models; define identity, network, backup, and cost controls; monitor usage.',
      pitfall: 'Assuming the cloud provider automatically configures customer permissions, data classification, and recovery is a shared-responsibility mistake.',
      check: 'Which cloud service model gives a customer the least responsibility for managing the underlying operating system?'
    },
    {
      focus: 'Enterprise information systems coordinate processes and data across organizational functions. They make shared operations more consistent but require careful configuration and governance.',
      concepts: ['ERP integrates processes such as finance, inventory, and procurement; CRM organizes customer interactions; SCM coordinates supply-chain activity.', 'Master data defines shared entities, while role-based workflows control who can approve or change a business transaction.'],
      example: 'A purchase order can flow from a department request through budget approval to supplier fulfilment and an auditable payment record.',
      workflow: 'Map the business process; define data ownership; configure roles and approvals; migrate records; test exceptions; monitor adoption and controls.',
      pitfall: 'Customizing an enterprise system without documenting changes can make upgrades and cross-department reporting difficult.',
      check: 'Why should a purchase approval workflow preserve both the approver and the decision timestamp?'
    },
    {
      focus: 'Cybersecurity protects systems and information against misuse, disruption, and unauthorized access. IT professionals apply controls proportionate to assets, threats, and operational context.',
      concepts: ['Confidentiality restricts disclosure; integrity protects correctness; availability keeps services usable when needed.', 'Defense combines prevention, detection, response, and recovery rather than depending on a single perimeter control.'],
      example: 'A lost laptop containing student information calls for device encryption, account revocation, incident reporting, and a tested recovery process.',
      workflow: 'Identify assets and data; assess likely threats; apply least privilege and updates; monitor signals; rehearse incident and recovery procedures.',
      pitfall: 'Installing security tools without maintaining them or reviewing alerts creates a false sense of protection.',
      check: 'Which part of the CIA triad is affected when a service is unavailable during an attack?'
    },
    {
      focus: 'Mobile computing supports portable devices and applications that operate across changing networks, power states, and physical contexts. Edge computing moves some processing closer to the data source.',
      concepts: ['Mobile applications manage intermittent connectivity, local storage, permissions, and synchronization; edge nodes reduce latency or backhaul traffic.', 'Device management policies can enforce updates, encryption, screen locks, and remote revocation.'],
      example: 'A field inspection app can capture observations offline, encrypt them locally, and synchronize changes when a trusted connection becomes available.',
      workflow: 'Design offline and reconnect behavior; minimize collected data; request permissions only when needed; secure local storage; test across devices and networks.',
      pitfall: 'Assuming mobile connectivity is continuous can lose user input or create conflicting updates.',
      check: 'What should an offline-capable app do when a record changed on both the device and server?'
    },
    {
      focus: 'IT service management organizes technology support around agreed services and user outcomes. A service desk records issues, restores service, and routes complex work to the right specialists.',
      concepts: ['An incident is an unplanned interruption; a problem is an underlying cause; a change is a controlled modification to a service.', 'Service-level objectives define measurable targets such as response time, resolution time, or availability.'],
      example: 'Repeated login failures are logged as incidents, correlated into a problem investigation, and resolved through a reviewed identity-service change.',
      workflow: 'Record impact and urgency; classify and prioritize; diagnose or escalate; communicate status; verify restoration; document a known fix.',
      pitfall: 'Closing a ticket when a workaround is supplied, without confirming the user can resume the required work.',
      check: 'How does problem management differ from resolving one individual incident?'
    },
    {
      focus: 'Business intelligence turns operational data into descriptive and diagnostic views that support decisions. Analytics quality depends on trustworthy definitions, appropriate context, and careful interpretation.',
      concepts: ['A data warehouse integrates historical data for analysis; a dashboard presents selected indicators; a KPI links a measure to an organizational objective.', 'Descriptive analytics summarizes what happened; predictive methods estimate what may happen but do not establish causation.'],
      example: 'A university can compare course completion by term while documenting how enrollment, withdrawal, and completion are defined.',
      workflow: 'Define the decision; identify authoritative data; clean and document measures; visualize trends; test interpretations; communicate uncertainty.',
      pitfall: 'Treating correlation between study time and grades as proof that one directly caused the other.',
      check: 'What additional evidence is needed before interpreting a correlation as a cause?'
    },
    {
      focus: 'IT governance aligns technology decisions with organizational objectives and assigns accountability for risk. Compliance demonstrates that relevant obligations are understood and supported by evidence.',
      concepts: ['A risk register records an event, likelihood, impact, owner, and treatment; residual risk remains after controls are applied.', 'Policies set expectations, standards define required practices, and procedures describe repeatable actions.'],
      example: 'A data-retention policy maps legal and institutional requirements to storage periods, deletion jobs, and audit evidence.',
      workflow: 'Identify obligations and owners; assess risk; choose treatment; map controls to evidence; review exceptions and update controls when systems change.',
      pitfall: 'Using a compliance checklist as a substitute for understanding the actual risk to students and services.',
      check: 'Why is residual risk recorded even after a mitigation has been implemented?'
    },
    {
      focus: 'Emerging technologies can change capabilities and risks, but adoption should follow a demonstrated need rather than novelty. Career development combines technical foundations with communication, ethics, and continued learning.',
      concepts: ['A proof of concept tests technical feasibility; a pilot evaluates workflow and user impact; production adoption requires support, governance, and a rollback plan.', 'A skills portfolio documents applied work and reflection rather than listing tools without evidence.'],
      example: 'Before adopting an AI help desk assistant, an organization tests answer accuracy, privacy, escalation to a person, cost, and impact on support staff.',
      workflow: 'Define the problem; compare mature and emerging options; run a bounded pilot; measure risks and outcomes; decide whether to scale, revise, or stop.',
      pitfall: 'Confusing a successful demonstration with a reliable, secure, and cost-effective operational service.',
      check: 'Which measures would you collect before scaling a technology pilot?'
    }
  ],
  'AI-401': [
    {
      focus: 'Artificial intelligence studies systems that perform tasks associated with perception, reasoning, language, or decision-making. Machine learning is a family of methods that infer patterns from examples rather than relying only on hand-coded rules.',
      concepts: ['A model maps inputs to outputs using learned parameters; training adjusts those parameters against data and an objective.', 'Generalization is performance on unseen examples; it must be measured separately from training fit.'],
      example: 'A spam classifier learns from labeled messages, then is evaluated on a held-out set of messages it did not train on.',
      workflow: 'Define the task and success measure; identify data and risks; select a baseline; train and validate; evaluate on unseen examples; monitor after release.',
      pitfall: 'Calling a model intelligent without specifying its task, evidence, limitations, or comparison baseline.',
      check: 'Why is a test set that was used repeatedly to tune a model no longer a fair final evaluation?'
    },
    {
      focus: 'Machine-learning data preparation transforms collected records into consistent, useful examples while preserving meaning and provenance. Poor preprocessing can create misleading performance or leak answers into the input.',
      concepts: ['Missingness can be meaningful and should be investigated before imputation; scaling makes numeric ranges comparable for some algorithms.', 'Train, validation, and test splits must respect time, person, or group boundaries when examples are related.'],
      example: 'When predicting student course outcomes, split by student rather than placing one learner’s records in both training and test sets.',
      workflow: 'Inspect schema and provenance; profile missing and invalid values; remove leakage; encode or scale as appropriate; fit transformations on training data only.',
      pitfall: 'Computing normalization statistics from the full dataset leaks information from validation and test examples.',
      check: 'Why should a scaler be fit on training data and then applied unchanged to the test set?'
    },
    {
      focus: 'Supervised learning uses labeled examples to predict a target. Regression predicts numeric quantities, while classification assigns examples to discrete categories.',
      concepts: ['Mean absolute error measures average numeric prediction distance; precision and recall describe different classification error trade-offs.', 'A decision threshold converts probabilities into labels and should reflect the relative cost of false positives and false negatives.'],
      example: 'Predicting house price is regression; flagging a potentially fraudulent transaction is classification, with recall often important but costly false alarms also considered.',
      workflow: 'Define label and baseline; split data; train candidate models; select metrics suited to the decision; examine errors by subgroup; tune a threshold.',
      pitfall: 'Using accuracy alone on an imbalanced dataset can hide failure on a rare but important class.',
      check: 'When fraud cases are rare, why might recall and precision be more informative than accuracy?'
    },
    {
      focus: 'Unsupervised learning looks for structure in data without a supplied target label. Clustering, dimensionality reduction, and density estimation can support exploration but do not automatically reveal meaningful categories.',
      concepts: ['K-means assigns points to a chosen number of centroid-based clusters and is sensitive to scaling and initialization.', 'Principal component analysis projects correlated numeric features onto directions that capture high variance.'],
      example: 'A library may cluster anonymized borrowing patterns to explore service use, then validate whether the groups are stable and useful before acting on them.',
      workflow: 'Scale and inspect features; select a method and assumptions; test multiple settings; assess stability; interpret patterns with domain experts.',
      pitfall: 'Treating a cluster label as a real-world identity or cause without independent validation.',
      check: 'Why does a clustering algorithm’s output need domain interpretation before it is used for decisions?'
    },
    {
      focus: 'Feature engineering expresses useful signals in a form a model can learn, while model selection compares candidates for a defined deployment task. Evaluation must avoid overfitting through repeated tuning.',
      concepts: ['A feature should be available at prediction time and derived without leaking the target; regularization penalizes overly complex fits.', 'Cross-validation estimates performance across folds, while a final untouched test set provides a last check.'],
      example: 'For predicting equipment failure, time-window summaries may be useful features, but measurements recorded after the failure must not enter the predictor.',
      workflow: 'Create a simple baseline; transform features within a training pipeline; compare candidates by cross-validation; tune on validation; report test performance once.',
      pitfall: 'Choosing a model solely by a leaderboard score can ignore calibration, inference cost, interpretability, or subgroup reliability.',
      check: 'What makes a feature unavailable or leaked at the moment a real prediction must be made?'
    },
    {
      focus: 'Artificial neural networks combine parameterized transformations into layers that learn representations. Deep learning uses multiple layers and often benefits from large datasets and substantial computation.',
      concepts: ['A neuron applies weighted inputs, a bias, and a nonlinear activation; backpropagation computes gradients for parameter updates.', 'Learning rate controls update size; loss measures task error; regularization and validation help control overfitting.'],
      example: 'A network can learn to classify handwritten digits by adjusting weights to reduce prediction loss over labeled images.',
      workflow: 'Normalize inputs; choose architecture and loss; train with minibatches; monitor validation loss; tune optimization; evaluate on held-out data.',
      pitfall: 'Increasing depth without sufficient data, validation, or regularization may improve training fit while worsening generalization.',
      check: 'What does backpropagation provide to the optimizer during training?'
    },
    {
      focus: 'Convolutional neural networks exploit local spatial structure in images. Shared filters detect patterns across positions, reducing parameters compared with fully connected layers over every pixel.',
      concepts: ['A convolutional filter responds to local patterns; stride and padding control the output dimensions.', 'Pooling or strided layers reduce spatial resolution, while deeper feature maps combine edges and textures into larger patterns.'],
      example: 'In a plant-leaf classifier, early filters may detect edges and veins while later layers combine them into features associated with disease categories.',
      workflow: 'Prepare labeled and normalized images; choose augmentations that preserve labels; train a CNN; inspect class-wise errors; test on a separate source.',
      pitfall: 'Augmentations that alter label meaning, such as flipping a direction-sensitive sign, can teach false invariances.',
      check: 'Why can a convolutional filter recognize the same visual feature at different image locations?'
    },
    {
      focus: 'Natural language processing represents and analyzes human language, whose meaning depends on context, morphology, and ambiguity. Language models estimate or generate sequences of tokens.',
      concepts: ['Tokenization divides text into model units; embeddings represent tokens or spans as vectors; attention weights contextual relationships.', 'A language model’s fluent output is not proof that its factual claims are correct or grounded.'],
      example: 'A support-ticket classifier can use text context to route a request, while a human reviews uncertain or high-impact classifications.',
      workflow: 'Define language and task; protect personal data; preprocess consistently; evaluate by language and user group; review errors and uncertainty.',
      pitfall: 'Assuming identical words always have identical meaning ignores context, dialect, and domain-specific usage.',
      check: 'How does context help distinguish an ambiguous word in two different sentences?'
    },
    {
      focus: 'Computer vision extracts information from images or video. Image recognition assigns labels, while detection and segmentation also locate objects or regions.',
      concepts: ['A bounding box localizes an object; semantic segmentation labels pixels by class; image classification assigns one or more labels to an image.', 'Lighting, viewpoint, resolution, and camera source can shift the data distribution and change error rates.'],
      example: 'A road-scene system may detect pedestrians and report bounding boxes, but must be evaluated at night and in poor weather as well as clear conditions.',
      workflow: 'Audit image provenance and consent; annotate consistently; split by source or subject; measure localization and classification errors; review safety-critical cases.',
      pitfall: 'Randomly splitting near-duplicate frames between train and test can exaggerate real-world performance.',
      check: 'Why should video frames from the same recording usually stay within one data split?'
    },
    {
      focus: 'Reinforcement learning trains an agent to choose actions through interaction with an environment. The agent balances immediate reward with future outcomes under uncertainty.',
      concepts: ['A state summarizes decision-relevant context; an action changes the environment; a reward encodes the objective.', 'Exploration gathers information about actions, while exploitation selects actions with currently estimated value.'],
      example: 'A simulated warehouse robot can learn routing policies, but a reward that ignores pedestrian safety could produce an unacceptable shortcut.',
      workflow: 'Define states, actions, and reward; build a safe simulator; compare with a baseline; evaluate across scenarios; constrain and monitor deployment.',
      pitfall: 'A poorly specified reward can be optimized in unintended ways even when the learning algorithm is implemented correctly.',
      check: 'What behavior could emerge if a robot is rewarded only for reaching its destination quickly?'
    },
    {
      focus: 'Generative AI models create text, images, audio, or other outputs by learning patterns from training data. Large language models predict token sequences and can be adapted with instructions, retrieval, or fine-tuning.',
      concepts: ['Prompting supplies task context; retrieval-augmented generation adds selected external evidence; fine-tuning changes model parameters using additional examples.', 'Sampling settings affect output variability, but do not guarantee truth, privacy, or originality.'],
      example: 'A course assistant can retrieve approved lesson notes and draft a response with source references, while clearly escalating unanswered questions.',
      workflow: 'Define allowed use; select trusted context; test factuality and unsafe outputs; protect input data; provide human review and feedback channels.',
      pitfall: 'Treating a plausible generated answer as verified evidence can propagate fabricated facts.',
      check: 'What benefit does retrieval add when a language model needs to answer from current course material?'
    },
    {
      focus: 'Explainable AI helps people understand how a model behaves, which evidence influenced an output, and where its limits lie. Explanation methods should match the audience and decision.',
      concepts: ['Feature attribution estimates how input features influence a particular prediction; a global explanation summarizes broader model behavior.', 'Calibration compares predicted confidence with observed frequencies; uncertainty should be communicated where it affects action.'],
      example: 'An admissions reviewer can inspect which factors influenced a risk flag, compare subgroup error rates, and retain authority to challenge the model.',
      workflow: 'Identify the user and decision; select an explanation method; test explanation stability; compare with known behavior; document limitations.',
      pitfall: 'A visually convincing explanation can be unstable or misleading and should not be treated as proof of causation.',
      check: 'How does a local explanation differ from a global description of model behavior?'
    },
    {
      focus: 'Responsible AI considers who benefits, who may be harmed, and how systems affect privacy, fairness, accountability, and human agency. Governance makes those responsibilities operational.',
      concepts: ['A fairness measure defines a particular disparity and may conflict with another measure; the appropriate choice depends on context and law.', 'Data minimization limits collection; impact assessments identify affected groups, mitigations, owners, and review points.'],
      example: 'Before using an automated attendance-risk score, a university checks data quality, proxy variables, appeal paths, access control, and consequences for students.',
      workflow: 'Map affected people; assess rights and harms; test representative subgroups; document mitigations; establish oversight, appeals, and periodic review.',
      pitfall: 'Removing a sensitive attribute does not eliminate bias when correlated proxy variables remain.',
      check: 'Why can fairness not be established merely by omitting a protected attribute from the model input?'
    },
    {
      focus: 'Deploying machine-learning systems includes packaging models, serving predictions, monitoring behavior, and safely updating data or parameters. Production performance can drift from laboratory results.',
      concepts: ['Data drift changes input distributions; concept drift changes the relationship between inputs and outcomes.', 'A model registry tracks versions and lineage; canary releases limit exposure while operational metrics are observed.'],
      example: 'A demand forecast service monitors input freshness, prediction latency, error after outcomes arrive, and differences across store regions.',
      workflow: 'Version data and model; validate a release candidate; deploy gradually; monitor service and quality indicators; roll back or retrain under documented criteria.',
      pitfall: 'Monitoring uptime alone misses a service that is available but producing systematically worse predictions.',
      check: 'Which metric could reveal prediction quality decline after delayed ground-truth labels become available?'
    },
    {
      focus: 'An AI capstone applies a complete problem-solving cycle, and an expert system encodes domain rules to provide traceable conclusions. The project must justify when learning or rules are appropriate.',
      concepts: ['A rule base stores explicit if-then knowledge; an inference engine applies rules to facts and can explain a decision path.', 'A case study compares the solution with a baseline, reports failure modes, and identifies the conditions in which it should not be used.'],
      example: 'A troubleshooting expert system can ask about symptoms, apply technician-reviewed rules, and show which rule led to each recommended check.',
      workflow: 'Bound the task; select model or rules based on evidence; validate with domain experts; evaluate errors and usability; document deployment safeguards.',
      pitfall: 'Presenting a prototype as an autonomous expert without validating its knowledge base or escalation behavior.',
      check: 'What advantage does an explicit rule trace offer when a user challenges an expert-system recommendation?'
    }
  ],
  'CS301': [
    {
      focus: 'Cybersecurity protects information and services from unauthorized disclosure, alteration, or interruption. The CIA triad gives a starting vocabulary for security goals and trade-offs.',
      concepts: ['Confidentiality limits access to authorized parties; integrity protects data and system correctness; availability supports timely access.', 'Controls can be preventive, detective, responsive, or recovery-focused, and should match assessed risk.'],
      example: 'Encrypting student records at rest supports confidentiality, audit logs help detect unauthorized changes, and tested backups support availability.',
      workflow: 'Identify assets and owners; consider threats and impact; select layered controls; verify them; monitor exceptions and recovery readiness.',
      pitfall: 'Focusing only on confidentiality can leave integrity and availability failures unaddressed.',
      check: 'Which CIA objective is threatened by an attacker changing a student’s grade record?'
    },
    {
      focus: 'Risk management prioritizes security work by examining threats, vulnerabilities, likelihood, and impact. Threat modeling makes assumptions and trust boundaries visible before controls are selected.',
      concepts: ['A threat is a potential cause of harm; a vulnerability is a weakness that could be exploited; risk combines likelihood and consequence.', 'STRIDE categorizes spoofing, tampering, repudiation, information disclosure, denial of service, and elevation of privilege.'],
      example: 'For a course portal, a threat model considers account takeover, unauthorized grade changes, exposed records, and service exhaustion at enrolment time.',
      workflow: 'Scope the system; map data flows and trust boundaries; enumerate threats; rate impact; choose mitigations; revisit assumptions after changes.',
      pitfall: 'A risk score without an owner, treatment, or review date does not manage the risk.',
      check: 'How does a vulnerability differ from a threat in a system risk assessment?'
    },
    {
      focus: 'Network security protects communication paths, network devices, and services against interception, alteration, and disruption. Secure communication depends on both protocol protections and correct endpoint configuration.',
      concepts: ['TLS protects data in transit and authenticates a server when certificates are validated; VPNs create protected tunnels across untrusted networks.', 'Firewalls enforce traffic rules; network segmentation limits which systems can communicate.'],
      example: 'A student portal should use TLS, isolate its database from public access, and permit database connections only from approved application services.',
      workflow: 'Inventory exposed services; define allowed flows; encrypt sensitive traffic; patch network devices; monitor logs; test access from trusted and untrusted zones.',
      pitfall: 'Encryption does not secure a compromised endpoint or fix overly broad network permissions.',
      check: 'Why should a database remain inaccessible directly from the public internet even when it uses encryption?'
    },
    {
      focus: 'Identity security establishes who a user is and how confidently that claim is verified. Authentication should resist credential theft while remaining usable and recoverable.',
      concepts: ['A password is a knowledge factor; a hardware security key is a possession factor; biometrics are inherence factors.', 'Multifactor authentication combines distinct factors; phishing-resistant methods bind authentication to the legitimate service.'],
      example: 'An administrator account uses a unique password plus a security key, while recovery codes are stored securely and tested before an emergency.',
      workflow: 'Use unique credentials; enable phishing-resistant MFA where available; protect recovery methods; review sign-in alerts; revoke lost factors promptly.',
      pitfall: 'Two passwords are not two-factor authentication because both are knowledge factors.',
      check: 'Why does combining a password with a security key provide stronger factor diversity than two passwords?'
    },
    {
      focus: 'Authorization determines which authenticated identities may perform specific actions on particular resources. Access-control models turn policy into enforceable permissions.',
      concepts: ['RBAC assigns permissions through job roles; ABAC evaluates attributes such as department, resource sensitivity, and context.', 'Least privilege grants only necessary access; deny-by-default requires an explicit grant before access is allowed.'],
      example: 'A student may read their own quiz results, while an instructor can review results for assigned courses but cannot edit another instructor’s course.',
      workflow: 'Define actors and resources; list required actions; choose a model; enforce checks on the server for each request; review and remove excess access.',
      pitfall: 'Hiding an admin link in the interface does not prevent a user from calling the underlying API.',
      check: 'Where must a course-access decision be enforced to resist a forged direct request?'
    },
    {
      focus: 'Cryptography provides mechanisms for confidentiality, integrity, authentication, and non-repudiation when algorithms and keys are used correctly. Key lifecycle management is as important as algorithm choice.',
      concepts: ['Symmetric encryption uses a shared secret for efficient data protection; public-key cryptography uses a key pair for operations such as key exchange and signatures.', 'A hash detects changes but does not encrypt data; a message authentication code uses a secret to authenticate integrity.'],
      example: 'A service encrypts a database backup with a managed key, restricts decryption access, rotates keys under policy, and tests restoration.',
      workflow: 'Select a reviewed protocol; generate and protect keys; define rotation and revocation; authenticate peers; monitor access; rehearse recovery.',
      pitfall: 'Hard-coding encryption keys beside encrypted data defeats the separation that protects the secret.',
      check: 'Why is a cryptographic hash not a substitute for encryption when confidentiality is required?'
    },
    {
      focus: 'Application security reduces flaws in design, code, dependencies, and deployment that could expose users or data. Secure development builds threat analysis and verification into normal engineering work.',
      concepts: ['Parameterized queries separate data from SQL instructions; output encoding reduces script injection in rendered content.', 'Server-side authorization and input validation protect trust boundaries; dependency updates address known third-party weaknesses.'],
      example: 'A course search endpoint uses parameterized filters, limits result size, validates identifiers, and verifies that the requester may view each returned record.',
      workflow: 'Model threats; use safe APIs; review changes; test authorization and invalid input; scan dependencies; monitor and patch released systems.',
      pitfall: 'Client-side validation improves usability but cannot be trusted as the only security control.',
      check: 'How does parameterized database access reduce injection risk?'
    },
    {
      focus: 'Endpoint security protects laptops, servers, and mobile devices that access organizational systems. Vulnerability management identifies, prioritizes, and remediates weaknesses across those assets.',
      concepts: ['Hardening disables unnecessary services and applies secure configuration; endpoint detection records behavior that may indicate compromise.', 'Patch priority should consider exploitability, exposure, asset importance, and available mitigations—not severity score alone.'],
      example: 'An internet-facing server with a known actively exploited flaw receives urgent mitigation before an isolated lab machine with a lower practical exposure.',
      workflow: 'Maintain an asset inventory; scan and validate findings; prioritize by risk; patch or mitigate; verify remediation; track exceptions to closure.',
      pitfall: 'A scanner’s reported finding is not automatically confirmed, but unverified findings should be investigated rather than ignored.',
      check: 'Why can an actively exploited moderate-severity flaw outrank an unexposed critical flaw?'
    },
    {
      focus: 'Malware is software used to perform unauthorized or harmful actions, while social engineering manipulates people into unsafe decisions. Threat actors differ in capability, access, and objectives.',
      concepts: ['Ransomware disrupts access or threatens disclosure; a trojan disguises harmful behavior as legitimate software; phishing uses deceptive messages to solicit action.', 'Indicators of compromise are observable artifacts; behavior-based detection can identify activity even when file signatures change.'],
      example: 'A user reports an unexpected attachment; the response team isolates the device, preserves evidence, checks related accounts, and warns affected recipients.',
      workflow: 'Verify the report through a trusted channel; avoid opening suspicious content; isolate affected assets; report quickly; preserve evidence and follow response guidance.',
      pitfall: 'Blaming an individual for a deceptive message discourages timely reporting and ignores technical controls that could reduce harm.',
      check: 'What should a user do after entering credentials on a suspected phishing page?'
    },
    {
      focus: 'Data security protects information throughout collection, use, sharing, retention, and deletion. Key management and loss-prevention controls help reduce both accidental exposure and deliberate theft.',
      concepts: ['Data classification maps sensitivity to handling rules; encryption protects content when storage or transport is exposed.', 'DLP systems detect or restrict transfers based on policy; tokenization replaces sensitive values with controlled substitutes.'],
      example: 'A student-data export is restricted to approved roles, minimized to required fields, encrypted in transit, and deleted after its approved purpose ends.',
      workflow: 'Classify data; minimize collection; apply access and encryption controls; monitor transfers; retain only as needed; verify secure deletion.',
      pitfall: 'Encrypting data without controlling who can access the decryption key does not meaningfully limit exposure.',
      check: 'Why should an organization minimize exported fields even when the file is encrypted?'
    },
    {
      focus: 'Security operations continuously collect and interpret signals to detect suspicious behavior and coordinate timely response. Monitoring quality depends on useful context, tuned alerts, and clear ownership.',
      concepts: ['A SIEM correlates events from multiple sources; an alert is a hypothesis requiring triage, not proof of compromise.', 'Detection rules should balance coverage with false positives and include an owner and response procedure.'],
      example: 'Multiple failed logins followed by a successful sign-in from an unusual location may trigger an investigation and session revocation.',
      workflow: 'Collect relevant logs; normalize time and identity; triage alerts by impact; investigate context; contain confirmed activity; improve detections.',
      pitfall: 'Collecting logs without retention, access control, or an analyst response path creates cost but little detection value.',
      check: 'What additional context would help distinguish a suspicious login alert from a legitimate user traveling?'
    },
    {
      focus: 'Incident response prepares an organization to contain, investigate, and recover from security events. Digital forensics preserves evidence so conclusions remain reliable and defensible.',
      concepts: ['Containment limits ongoing harm; eradication removes the cause; recovery restores trusted service; lessons learned improve future readiness.', 'A chain of custody records who handled evidence, when, and how; forensic copies preserve an original for later examination.'],
      example: 'After a compromised server is isolated, responders preserve logs and disk evidence before rebuilding it from a known-good image.',
      workflow: 'Prepare roles and contacts; identify and classify the incident; contain safely; preserve evidence; eradicate and recover; review lessons.',
      pitfall: 'Rebooting or cleaning a compromised system before evidence is preserved can destroy useful forensic details.',
      check: 'Why document chain of custody when collecting a forensic disk image?'
    },
    {
      focus: 'Security governance assigns decision rights, accountability, and oversight for protecting organizational information. Compliance maps applicable obligations to controls and demonstrable evidence.',
      concepts: ['A policy expresses management intent; a standard states mandatory requirements; a procedure gives implementation steps.', 'An audit trail records relevant actions; control evidence shows whether a safeguard operated during the period reviewed.'],
      example: 'A privacy requirement can map to access reviews, retention rules, staff training, and dated evidence that exceptions were approved.',
      workflow: 'Identify obligations and assets; assign owners; map requirements to controls; collect evidence; review exceptions; update governance when systems change.',
      pitfall: 'Passing an audit snapshot does not prove that a control remains effective after people, systems, or data flows change.',
      check: 'How does a standard differ from a procedure in a security program?'
    },
    {
      focus: 'Business continuity keeps priority services operating during disruption, while disaster recovery restores technology and data after severe failure. Plans need tested roles, dependencies, and recovery objectives.',
      concepts: ['Recovery time objective sets the target time to restore a service; recovery point objective sets the acceptable amount of data loss measured in time.', 'A business impact analysis identifies critical processes, dependencies, and consequences of downtime.'],
      example: 'A learning platform may restore authentication and course access before lower-priority reporting, using replicated backups aligned with its recovery targets.',
      workflow: 'Identify critical services; map dependencies; set recovery objectives; prepare alternate procedures and backups; test scenarios; update plans after changes.',
      pitfall: 'A backup is not a disaster-recovery plan unless restoration order, access, dependencies, and responsible people are known.',
      check: 'Which recovery objective expresses the maximum tolerable data-loss window?'
    },
    {
      focus: 'A cybersecurity capstone combines prevention, detection, response, and evidence-based communication for a bounded defensive problem. A clear report explains scope, assumptions, findings, and residual risk.',
      concepts: ['A defense-in-depth plan maps multiple controls to specific threats and identifies what happens when one control fails.', 'An executive summary translates technical evidence into impact, priority, owner, and recommended action.'],
      example: 'A campus lab assessment reports exposed services, verified configuration weaknesses, prioritized remediations, retest evidence, and limitations of the assessment.',
      workflow: 'Agree on authorized scope; inventory assets; assess defensively; validate findings; prioritize fixes; retest; communicate safely and accurately.',
      pitfall: 'Reporting an unverified scanner alert as a confirmed compromise undermines trust and can cause unnecessary disruption.',
      check: 'What evidence should accompany a claim that a security weakness has been remediated?'
    }
  ]
};

const dsaReview = [
  ['Trace an insertion at the start of an array and a linked list; compare how many elements move and what references change.', 'When is indexed access more important than cheap insertion, and which representation suits it?', 'Draw the memory layout of an array, then explain why its index can be calculated directly.'],
  ['Classify each example as linear, hierarchical, or network-shaped, then explain whether it is static or dynamically sized.', 'Choose a structure for a browser history, a family tree, and a road map; justify each choice.', 'Compare how arrays, linked lists, trees, and graphs represent relationships among values.'],
  ['State the input, output, precondition, and termination condition for a greatest-common-divisor algorithm.', 'Trace Euclid’s algorithm on two small values and explain why each remainder step preserves the answer.', 'Explain how a loop invariant and a decreasing measure support correctness and termination.'],
  ['Count the dominant operations in nested loops and express the growth using Big-O notation.', 'Compare O(n log n) and O(n²) at increasing input sizes, then discuss the cost of auxiliary memory.', 'Explain why Big-O describes an asymptotic upper bound rather than an exact running time.'],
  ['Trace array indices for insertion, deletion, and a two-dimensional row-column lookup.', 'Design an in-place array operation and identify its boundary cases and shift cost.', 'Explain contiguous storage, index arithmetic, and the difference between access time and insertion cost.'],
  ['Draw next-pointer changes for inserting and deleting a node at the head and in the middle.', 'Compare singly linked, doubly linked, and circular lists for a playlist with backward navigation.', 'Explain why a linked list needs traversal for indexed lookup even though node insertion can be constant-time.'],
  ['Simulate push and pop operations for a nested expression and show the stack after each token.', 'Use a stack to validate balanced brackets; state what happens on underflow.', 'Explain how the call stack records return locations and local state during recursion.'],
  ['Trace enqueue and dequeue order for a service desk; compare a FIFO queue with a priority queue.', 'Choose a circular queue capacity and explain how front and rear indices wrap around.', 'Describe how a priority queue differs from a regular queue and name a suitable scheduling use.'],
  ['Insert values into a binary search tree, trace an in-order traversal, and explain why it yields sorted keys.', 'Analyze search height for a balanced tree and a degenerate chain; explain the difference.', 'Describe the three cases for deleting a node from a binary search tree.'],
  ['Represent a small network as an adjacency list and adjacency matrix; compare their storage costs.', 'Trace BFS and DFS from the same start vertex and explain how their visit order differs.', 'Explain how BFS discovers shortest paths by edge count in an unweighted graph.'],
  ['Trace linear search on unsorted input and binary search on sorted input, including a missing target.', 'State the sorted-input precondition for binary search and what fails if it is ignored.', 'Compare search costs for small unsorted data and large sorted data.'],
  ['Trace one pass of insertion sort and merge sort; identify where each algorithm stores temporary data.', 'Compare stability, extra space, and worst-case growth for common sorting algorithms.', 'Choose a sorting method for nearly sorted input and justify the choice using its behavior.'],
  ['Write a recursive definition with a base case, then trace its call stack for a small input.', 'Use divide-and-conquer to split, solve, and combine a problem; identify the recurrence.', 'Explain how a missing or unreachable base case causes nontermination or stack exhaustion.'],
  ['For a new problem, state the input constraints, choose a candidate structure, and test edge cases before coding.', 'Compare a brute-force solution with a more efficient approach and identify the added complexity.', 'Explain how to move from a clear problem statement to a correct, testable algorithm.'],
  ['Define terms such as invariant, traversal, stable sort, and amortized cost using a concrete example.', 'Select a structure for a real application and discuss the operation it makes efficient.', 'Explain how data structures support search, scheduling, routing, and storage in practical software.']
];

const dsaAlgorithms = {
  1: `INPUT values, target
FOR each index i from 0 to length(values) - 1
  IF values[i] equals target
    RETURN i
RETURN NOT_FOUND`,
  3: `INPUT a, b
WHILE b is not zero
  remainder = a MOD b
  a = b
  b = remainder
RETURN a`,
  5: `prefix[0] = values[0]
FOR i from 1 to length(values) - 1
  prefix[i] = prefix[i - 1] + values[i]
RETURN prefix`,
  6: `newNode.next = current.next
current.next = newNode
IF list is doubly linked
  update the previous link of current.next`,
  7: `CREATE empty stack
FOR each character in expression
  IF character is an opening bracket
    PUSH character
  ELSE IF character is a closing bracket
    IF stack is empty OR top does not match
      RETURN INVALID
    POP
RETURN VALID only if stack is empty`,
  8: `IF queue is full
  REPORT overflow
ELSE
  rear = (rear + 1) MOD capacity
  items[rear] = newItem
  count = count + 1`,
  9: `current = root
WHILE current is not empty
  IF key equals current.key
    RETURN FOUND
  IF key is smaller
    current = current.left
  ELSE
    current = current.right
RETURN NOT_FOUND`,
  10: `CREATE empty queue and visited set
ADD start vertex to both
WHILE queue is not empty
  vertex = REMOVE_FRONT(queue)
  FOR each unvisited neighbor of vertex
    MARK neighbor visited
    ADD neighbor to queue`,
  11: `low = 0
high = length(values) - 1
WHILE low <= high
  middle = floor((low + high) / 2)
  IF values[middle] equals target
    RETURN middle
  IF values[middle] < target
    low = middle + 1
  ELSE
    high = middle - 1
RETURN NOT_FOUND`,
  12: `MERGE_SORT(items)
  IF length(items) <= 1
    RETURN items
  split items into left and right halves
  RETURN MERGE(MERGE_SORT(left), MERGE_SORT(right))`,
  13: `FACTORIAL(n)
  IF n equals 0
    RETURN 1
  RETURN n * FACTORIAL(n - 1)`,
  14: `VALIDATE input and constraints
SELECT a candidate data structure
BUILD a simple correct solution
IMPROVE the dominant cost if needed
TEST boundaries and compare with expected results`
};

const dsaReferenceMarker = '<!-- DSA_REFERENCE_START -->';

function renderContent(title, plan, courseCode, referenceNotes = '') {
  const steps = plan.workflow.split(';').map((step) => step.trim()).filter(Boolean);
  const process = steps.length > 0
    ? steps
    : [plan.workflow.trim()];
  const diagramSteps = process.slice(0, 5);
  const algorithm = plan.algorithm
    ? `\`\`\`text\n${plan.algorithm}\n\`\`\``
    : `\`\`\`text\nBEGIN\n${process.map((step, index) => `  ${index + 1}. ${step}`).join('\n')}\n  VERIFY the result against the stated goal\nEND\n\`\`\``;
  const escapedConcepts = plan.concepts.map((concept) => concept.replace(/\|/g, '\\|'));
  const firstConcept = plan.concepts[0].replace(/[.!?]\s*$/, '');
  const professionalPractice = courseCode === 'CS301'
    ? 'Keep activity authorized and scoped, minimize sensitive data, preserve evidence carefully, and communicate uncertainty without overstating a finding.'
    : courseCode === 'AI-401'
      ? 'Record the dataset, assumptions, evaluation method, and known limitations; consider bias, privacy, reproducibility, and the effect of model errors on people.'
      : courseCode === 'IT-101'
        ? 'Document configuration and ownership, apply changes in a controlled way, monitor the result, and plan recovery before changing a shared service.'
        : courseCode === 'CS201'
          ? 'Choose a representation from measured operations and constraints, explain its time and memory costs, and test boundary cases before relying on it.'
          : 'Record the requirement and design trade-offs, validate the behavior with evidence, and make the result maintainable for the next person.';
  const retainedNotes = courseCode === 'CS201'
    ? `\n\n${dsaReferenceMarker}${referenceNotes.trim() ? `\n\n**Detailed notes retained from this module**\n\n${referenceNotes.trim()}` : ''}`
    : '';

  return `# ${title}

## 1. Module overview
${plan.focus}

## 2. Learning outcomes
By the end of this module, you should be able to explain the main idea behind ${title}, describe both core concepts below, apply the method to a concrete situation, and justify your choices using evidence rather than guesswork.

## 3. Why this topic matters
${plan.example} This illustrates how the topic affects a real decision, not just a definition to memorize.

## 4. Prerequisites and context
For ${title.toLowerCase()}, begin with the problem in the example and list its inputs, expected outcome, constraints, and affected people or components. This gives the concepts below a concrete context instead of treating them as isolated terminology.

## 5. Key terms
| Concept | Meaning in this module | Practical significance |
| --- | --- | --- |
| Core idea A | ${escapedConcepts[0]} | Use it to analyze ${title.toLowerCase()} in the given scenario. |
| Core idea B | ${escapedConcepts[1]} | Use it to compare an alternative and explain the trade-off. |

## 6. Core concept: first principle
${plan.concepts[0]} Connect this principle to the constraints of the example: a useful explanation should state what it enables and what cost or condition it introduces.

## 7. Core concept: second principle
${plan.concepts[1]} Apply it alongside the first principle rather than treating the two ideas as isolated vocabulary.

## 8. How the concepts fit together
The first concept helps decide or describe the structure of a solution; the second clarifies how that solution behaves or is evaluated. Together they provide a way to reason about ${title.toLowerCase()} before implementation.

## 9. Step-by-step method
${process.map((step, index) => `${index + 1}. ${step}`).join('\n')}

## 10. Algorithm or process sketch
This ${plan.algorithm ? 'pseudocode' : 'decision sequence'} applies to ${title.toLowerCase()}; adapt each step to the stated constraints and verify the outcome before using it in a real system.

${algorithm}

## 11. Compare the main ideas
| Question | First concept | Second concept |
| --- | --- | --- |
| What to inspect | ${escapedConcepts[0]} | ${escapedConcepts[1]} |
| When it helps | Analyze the main requirement in ${title.toLowerCase()}. | Check the alternative, constraint, or quality goal in the same case. |
| Trade-off to explain | State its benefit and the condition it depends on. | State its benefit and the cost or limitation it introduces. |

## 12. Worked example
${plan.example}

For this ${title.toLowerCase()} example, name the input, apply the steps in order, and check that the outcome satisfies the stated need. If the result fails, identify which assumption or step in this scenario needs revision.

## 13. Process flow diagram
\`\`\`text
START
  |
${diagramSteps.map((step, index) => `${index === diagramSteps.length - 1 ? '  +-- ' : '  |   '}${index + 1}. ${step}`).join('\n')}
  |
  +-- Check result and handle exceptions
  |
  +-- END
\`\`\`

## 14. Practical implementation checklist
For ${title.toLowerCase()}, verify the following before accepting a solution:
- State the goal and constraints before choosing an approach.
- Confirm each step has the information and resources it needs.
- Make the decision points and expected result explicit.
- Record assumptions so another person can review or reproduce the work.
- Check the result against this module's review question: ${plan.check}

## 15. Validation and testing
Check a normal case, a boundary case, and a case that violates an assumption. Compare the observed result with the expected behavior, and use this question to guide the review: ${plan.check}

## 16. Limitations and common pitfalls
${plan.pitfall}
Also consider how the solution behaves when the scale, input quality, user needs, or operating environment changes. A sound answer states where the approach is useful and where another option may be safer or more efficient.

## 17. Review questions
- ${plan.check}
- Which constraint in the ${title.toLowerCase()} example most affects the choice of approach?
- What edge-case test would help validate this principle: ${firstConcept}?

## 18. Practice activity and key takeaways
**Practice:** ${plan.check} Write a short answer, draw the relevant representation or process, and support your answer with a small worked example.

**Takeaway for ${title}:** Understand its concepts, follow the method in this lesson, and validate the result against requirements and edge cases. In professional work, ${professionalPractice}${retainedNotes}
`;
}

async function main() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) throw new Error('Supabase URL and service key must be configured.');

  const supabase = createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { data: courses, error: coursesError } = await supabase
    .from('courses')
    .select('id,code,title');
  if (coursesError) throw coursesError;

  let updated = 0;
  for (const [code, coursePlans] of Object.entries(plans)) {
    const course = courses?.find((row) => row.code === code);
    if (!course) throw new Error(`Expected course ${code} was not found.`);
    const { data: modules, error: modulesError } = await supabase
      .from('modules')
      .select('id,title,position')
      .eq('course_id', course.id)
      .order('position', { ascending: true });
    if (modulesError) throw modulesError;
    if (!modules || modules.length !== coursePlans.length) {
      throw new Error(`${code} expected ${coursePlans.length} modules; found ${modules?.length ?? 0}.`);
    }

    for (const courseModule of modules) {
      const plan = coursePlans[courseModule.position - 1];
      if (!plan) throw new Error(`${code} has an unexpected module position ${courseModule.position}.`);
      const { error } = await supabase
        .from('modules')
        .update({ content: renderContent(courseModule.title, plan, code) })
        .eq('id', courseModule.id)
        .eq('course_id', course.id);
      if (error) throw new Error(`${courseModule.title}: ${error.message}`);
      updated++;
    }
  }

  const dsa = courses?.find((row) => row.code === 'CS201');
  if (!dsa) throw new Error('Expected course CS201 was not found.');
  const { data: dsaModules, error: dsaError } = await supabase
    .from('modules')
    .select('id,title,position,content')
    .eq('course_id', dsa.id)
    .order('position', { ascending: true });
  if (dsaError) throw dsaError;
  if (!dsaModules || dsaModules.length !== dsaReview.length) {
    throw new Error(`CS201 expected ${dsaReview.length} modules; found ${dsaModules?.length ?? 0}.`);
  }

  const repeatedPractice = [
    '- Apply this topic to a realistic system requirement and justify the chosen structure, algorithm, or data representation.',
    '- Compare at least two alternatives using time complexity, space complexity, implementation risk, and maintenance cost.',
    '- Trace a small example step by step, including edge cases such as empty input, duplicates, overflow, or disconnected data.',
    '- Explain why the approach is correct and identify conditions under which it may perform poorly.'
  ].join('\n');
  const repeatedExam = [
    '### Common Examination and Interview Prompts',
    '- Define the core concept and draw a representative diagram.',
    '- Analyze the best, average, and worst cases where applicable.',
    '- Write or explain an algorithm using clear pseudocode.',
    '- Give a practical use case and compare the solution with an alternative.'
  ].join('\n');
  const repeatedStudyMethod = '> **Study method:** Learn the definitions, trace examples manually, analyze complexity, identify edge cases, and then implement and test a clean solution.';

  for (const courseModule of dsaModules) {
    const review = dsaReview[courseModule.position - 1];
    let content = (courseModule.content || '').replace(/^# [^\r\n]*/, `# ${courseModule.title}`);
    if (!content.startsWith('# ')) content = `# ${courseModule.title}\n\n${content}`;
    content = content.replace(repeatedPractice, `### Topic-specific practice\n- ${review[0]}\n- ${review[1]}`);
    content = content.replace(repeatedExam, `### Focused review\n- ${review[2]}`);
    content = content.replace(repeatedStudyMethod, `> **Study method:** ${review[1]}`);
    if (courseModule.position === 1) {
      content = content.replace(/```text[\s\S]*?```/, '```text\nINPUT values, target\nFOR each index i\n  IF values[i] equals target: RETURN i\nRETURN NOT_FOUND\n```');
    } else if (courseModule.position === 3) {
      content = content.replace(/```text[\s\S]*?```/, '```text\nINPUT a, b\nWHILE b is not zero\n  remainder = a MOD b\n  a = b\n  b = remainder\nRETURN a\n```');
    }
    let referenceNotes;
    const markerIndex = content.indexOf(dsaReferenceMarker);
    const notesHeading = '**Detailed notes retained from this module**';
    const notesHeadingIndex = content.indexOf(notesHeading);
    if (markerIndex >= 0 && notesHeadingIndex >= 0 && notesHeadingIndex < markerIndex) {
      referenceNotes = content.slice(notesHeadingIndex + notesHeading.length, markerIndex).trim();
    } else if (markerIndex >= 0) {
      referenceNotes = content.slice(markerIndex + dsaReferenceMarker.length).trim()
        .replace(/^\*\*Detailed notes retained from this module\*\*\s*/, '');
    } else {
      referenceNotes = content.replace(/^# [^\r\n]*\r?\n?/, '').trim();
    }
    referenceNotes = referenceNotes.replace(/^#{1,6}\s+(.+)$/gm, '**$1**');
    const plan = {
      focus: `This module develops a practical understanding of ${courseModule.title}. Use the lesson notes below to connect its definitions, representations, and operations to the review task.`,
      concepts: [review[0], review[1]],
      example: review[0],
      workflow: `Describe the task using this topic: ${review[0]}; compare alternatives using this question: ${review[1]}; finish by checking the principle: ${review[2]}.`,
      pitfall: review[2],
      check: review[1],
      algorithm: dsaAlgorithms[courseModule.position]
    };
    const expandedContent = renderContent(courseModule.title, plan, 'CS201', referenceNotes);
    const { error } = await supabase
      .from('modules')
      .update({ content: expandedContent })
      .eq('id', courseModule.id)
      .eq('course_id', dsa.id);
    if (error) throw new Error(`${courseModule.title}: ${error.message}`);
    updated++;
  }

  console.log(`Updated ${updated} topic-specific modules across all five courses.`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
