# SportPro Universe Security Specification

## 1. Data Invariants
1. **PII Isolation**: Private user records (`/users/{userId}`) are strictly readable and writable only by the authenticated owner (`request.auth.uid == userId`) or a verified Superadmin (`isAdmin()`).
2. **Self-Assigned Privilege Prevention**: Users cannot assign themselves Superadmin status or elevate an existing membership role to `Superadmin`, `Presidente`, or `Administrador` via client update without being an institution owner or Superadmin.
3. **Master Gate Membership**: Every institutional subcollection (`alerts`, `messages`, `module_items`, `audit_logs`) verifies active membership in `/institutions/{institutionId}/memberships/{request.auth.uid}` or Superadmin status.
4. **Terminal State Locking**: Once an `EmergencyAlert` reaches `status == 'resolved'`, only an admin or institution owner can modify it.
5. **Immutable Audit Trail**: `audit_logs` entries cannot be updated or deleted once created.
6. **Temporal & Identity Integrity**: `createdAt` / `updatedAt` are bound to `request.time`, and creator/actor/emitter UIDs must match `request.auth.uid`.
7. **Planning & Media Isolation**: Every `planning_records` and `planning_media` document belongs to `/institutions/{institutionId}` and strictly requires active verified membership (`isMember(institutionId)`), staff authority for plan/library mutations, and bounded array/string sizes. `planning_media` never stores binary/base64 payloads—only Firebase Storage URLs and metadata.
8. **Exercise Library RBAC & Scope Governance**: `/global_exercises` are strictly mutable only by verified Superadmins (`isAdmin()`). Institutional exercises, categories, tags, media, variants, progressions, and collections under `/institutions/{institutionId}/...` enforce `isMember(institutionId)` on reads, isolate `personal` scope records to `ownerUid == request.auth.uid`, require `isStaffOrOwner(institutionId)` for `institutional` scope mutations, and keep `exerciseHistory` strictly immutable.
9. **Training Lab Isolation & Athlete Boundary**: All 12 Training Lab collections (`dailyWorkouts`, `workoutBlocks`, `workoutExercises`, `workoutGroups`, `workoutParticipants`, `workoutMaterials`, `workoutMedia`, `workoutTimers`, `workoutExecution`, `workoutTemplates`, `workoutHistory`, `workoutDiagrams`) isolate data per institution (`isMember(institutionId)`), restrict structural workout/template authoring to staff/owners (`isStaffOrOwner(institutionId)`), allow athletes to submit only their own execution logs (`workoutExecution`) without altering workout templates/blocks, prohibit `data:` base64 URIs in `workoutMedia`, and keep `workoutHistory` immutable.
10. **Centralized Taxonomy Integrity**: `/institutions/{institutionId}/sports`, `/disciplineCategories`, and `/trainingAreas` serve as the single authoritative source of truth. Reads require verified institutional membership (`isMember(institutionId)`), and writes/archives require verified staff/owner privilege (`isStaffOrOwner(institutionId)`) with strict field validation and immutable identity/creation timestamps.
11. **Institutional Chat Isolation & Governance**: `/institutions/{institutionId}/chat_conversations` and `/messages` isolate reads and writes by institution membership, participant list (`memberUids`), and role sector permissions (`allowedRoles`), enforce `onlyAdminsCanPost` on group broadcasts, forbid `data:` or `javascript:` URIs in `attachmentUrl`, restrict message edits and `deletedForAll` mutations strictly to the author or institution admin, and confine `/users/{userId}/chat_prefs` and `/chat_presence/{userId}` writes to the owning user.
12. **Central Person Deduplication, Minor Protection & Private Documents**: `/institutions/{institutionId}/persons` exposes only directory-safe roster attributes (never minor PII, DNI, contact data, or clinical details), while `/institutions/{institutionId}/persons/{personId}/private/{docId}` isolates PII, minor legal/guardian fields, allergies/medical notes, and private document metadata so reads require `isStaffOrOwner(institutionId)`, `isAdmin()`, self (`linkedUserId == request.auth.uid`), or a verified linked guardian (`request.auth.uid in guardianUids`). `family_links` and `family_authorizations` isolate guardian signatures and dependent bindings per `guardianUid` + staff, and `hr_records` / `contract_records` enforce `isLeadershipOrAdmin(institutionId)` strictly.
13. **Stage 5 Kinesiology Clinical Privacy, Treating-Clinician Scoping & Closed-Note Lock**: `/institutions/{institutionId}/kinesiology_records/{recordId}` isolates clinical notes (`clinical_restricted`) to verified health professionals (`isHealthClinicalRole`), enforces treating-clinician scoping (`treatingClinicianUid` / `authorizedClinicianUids`) on `clinical_private` records (`AX-05-078`), blocks overwriting or deleting locked notes (`isLocked == true`, `AX-05-077`) permitting only additive corrections (`corrections`, `accessLogs`, `history`, `updatedAt`, `AX-05-080`) by health professionals, and prevents guardians from reading minor records without verified legal guardian consent (`guardianConsentVerified`).
14. **Stage 6 Sports Nutrition Privacy, Allergy-Ops Separation & Closed-Note Lock**: `/institutions/{institutionId}/nutrition_records/{recordId}` isolates private clinical nutrition notes (`nutrition_clinical_private`, `nutrition_clinical_team`) to verified `Nutricionista`/health professionals, restricts non-clinical kitchen/catering/coaching roles (`AX-02-047`, `AX-02-053`..`055`) solely to `operational_food_allergies` food safety alerts, enforces verified legal guardian consent (`guardianConsentVerified`) on minors for `AX-06-010`/`030`/`061`/`087`, and blocks overwriting or deleting locked notes (`isLocked == true`) allowing only additive corrections (`corrections`, `versionHistory`, `accessLogs`, `history`, `updatedAt`).
15. **Stage 7 Kitchen Operations, Institutional Menu Approval, Clinical Diet Isolation & HACCP Lock**: `/institutions/{institutionId}/food_operations_records/{recordId}` isolates private special clinical diets (`special_diet_clinical_private`, `AX-07-064`/`065`) to authorized `Nutricionista`/health roles while exposing only operational allergy labels (`operational_food_allergies`) to non-clinical kitchen/catering roles (`AX-02-053`..`056`), requires clinical role authority to set `nutritionApproved == true` on `AX-07-015`/`030`/`064`/`065`, enforces safe `https?://` `photoReferenceUrl` values (blocking `data:`/`javascript:` URIs), requires verified minor consent (`guardianConsentVerified`) when `nutritionApproved == true` on minor records, blocks `AX-02-098` from writes, and locks closed quality/menu records (`isLocked == true`) against overwrites or deletion.
16. **Stage 11 Education, Coexistence, Inclusion DUA, Minor Custody & Academic Leadership Lock**: `/institutions/{institutionId}/academic_education_records/{recordId}` enforces `institutionId` tenant isolation, restricts reserved school coexistence incidents (`AX-11-055`) and orientation referrals (`AX-11-056`) to orientation/safeguarding/leadership roles, isolates inclusive adjustments/PPI (`orientation_inclusion_restricted`) to orientation/leadership or verified consenting legal guardians (`guardianUid`), restricts `academic_leadership_private` (`11.10`) to Rectoría/Dirección Académica, requires verified legal guardian consent (`guardianVerified == true && guardianConsentVerified == true`) for minor-sensitive records, enforces HTTPS-only `mediaUrl`, blocks `AX-02-098` from reads/writes inside the school ledger, and prevents overwriting or deleting locked/closed records (`isLocked == true`) allowing only leadership additive amendments.
17. **Stage 12 Professional Training, Credential Integrity, Clinical Continuing-Ed Separation & Tutoring Guardrails**: `/institutions/{institutionId}/training_academy_records/{recordId}` enforces `institutionId` tenant isolation, isolates `clinical_continuing_ed_restricted` (`AX-12-086/087/088`) writes (and `AX-12-086` reads) to authorized clinical professionals (`isHealthClinicalRole`), isolates `tutoring_dropout_restricted` (`AX-12-045/059` & `12.6`) from unauthorized peers, restricts `training_center_leadership_private` (`12.10` except `AX-12-092`) to leadership/admin, enforces verified legal guardian consent (`guardianVerified == true && guardianConsentVerified == true`) on minors, enforces HTTPS-only `mediaUrl`, blocks `AX-02-098` from reads/writes, and protects issued credentials/locked records (`isLocked == true`) against payload mutation or deletion while allowing only leadership additive amendments.
18. **Stage 13 Artistic & Cultural Disciplines Privacy, Jury Confidentiality, Wardrobe Measurements & Minor Image Consent**: `/institutions/{institutionId}/artistic_academy_records/{recordId}` enforces `institutionId` tenant isolation, restricts `jury_deliberation_private` (`AX-13-054/056/057`) strictly to Artistic Direction/Faculty/Staff, restricts `wardrobe_measurements_restricted` (`AX-13-071`) strictly to Artistic Direction/Faculty/Wardrobe and the titular artist or legal guardian (`ownerUid`/`artistUid`/`guardianUid`), restricts `artistic_direction_private` (`13.10`) to Artistic Leadership/Coordinators, enforces verified legal guardian verification and image consent (`guardianVerified == true && guardianConsentVerified == true`) on minors across auditions/image dissemination/events (`AX-13-060/089`), enforces HTTPS-only `mediaUrl`, blocks `AX-02-098` from reads/writes, and prevents overwriting or deleting locked/closed gala or pedagogical records (`isLocked == true`) allowing only leadership additive amendments.
19. **Stage 14 Swimming & Aquatic Facilities Privacy, Lifeguard/Safety Logs, Obstetric Clearance & Minor Safeguarding**: `/institutions/{institutionId}/aquatic_center_records/{recordId}` enforces `institutionId` tenant isolation, restricts `pool_safety_clinical_guarded` (`AX-14-036/039/067`) and requires verified `aptitudeClearanceVerified == true` for pregnancy classes (`AX-14-067`), keeps `aquatic_direction_private` (`AX-14-060/071/075/092/100`) restricted to Leadership/Safety, enforces `guardianVerified == true && guardianConsentVerified == true` on `family_minor_safeguarding` & minor deep-zone/locker/pickup records (`AX-14-009/035/037/038/039/066/081/082/083/085`), enforces HTTPS-only `mediaUrl`, blocks `AX-02-098`, and locks closed records (`isLocked == true`) against payload mutation or deletion.
20. **Stage 15 Martial Arts, Dojos, Combat Safety, Minor Contact Authorization & Clinical Restriction Guards**: `/institutions/{institutionId}/martial_arts_records/{recordId}` enforces `institutionId` tenant isolation, isolates confidential risk referrals (`AX-15-077`) strictly to Leadership/Health roles, restricts `AX-15-027` / `clinicalRestrictionActive` writes to Leadership/Health roles while requiring an external professional source and expiry date (zero auto-diagnosis), enforces minor guardian verification (`guardianVerified == true && guardianConsentVerified == true`) and explicit contact authorization (`contactAuthorizedVerified == true`) for minor sparring/contact (`AX-15-021`/`AX-15-071`), protects `martial_direction_private` (`AX-15-089` / `15.10`), enforces HTTPS-only `mediaUrl`, blocks `AX-02-098` from reads/writes, and protects locked belt exam acts and credentials (`isLocked == true`) against payload mutation or deletion allowing only leadership additive amendments.
21. **Stage 17 Massage Therapy, Non-Clinical Recovery, Cryotherapy Protocol & Referral Privacy**: `/institutions/{institutionId}/wellness_recovery_records/{recordId}` enforces `institutionId` tenant isolation, restricts criotherapy (`AX-17-007`) to verified center protocol (`protocolVerified == true`) and valid operator credentials (`operatorCredentialVerified == true`), requires explicit `declaredSource` for contraindication/allergy/referral records (`AX-17-012`/`054`/`025`/`038`/`075`) with zero automated medical diagnosis, isolates kinesiology/warning referrals (`AX-17-038`/`AX-17-075`) from unauthorized peers and reserves clinical authority strictly to Leadership/Health (`AX-02-047` stays non-clinical), requires verified legal guardian consent (`guardianVerified == true && guardianConsentVerified == true`) plus `modalityConsentVerified == true` for minors (`AX-17-013`/`AX-17-076`), protects `wellness_direction_private` (`17.10`), enforces HTTPS-only `mediaUrl`, blocks `AX-02-098`, and locks closed records (`isLocked == true`) against payload mutation or deletion allowing only leadership additive amendments.
22. **Stage 20 Camps, Colonies, Outdoor Excursions, Minor Custody, Allergy Source & Geodata Protection**: `/institutions/{institutionId}/camp_colony_records/{recordId}` enforces `institutionId` tenant isolation, requires verified legal guardian & specific consents on minor records (`guardianVerified == true && guardianConsentVerified == true`, plus `outdoorActivityConsentVerified` on `AX-20-004`, `pickupAuthorizedVerified` on `AX-20-025/026/030`, `imageConsentVerified` on `AX-20-084`, and `travelCommConsentVerified` on `AX-20-088`), enforces declared source (`declaredSource`) on allergy/dining/menu disclosures (`AX-20-006/066/087`) with zero automatic clinical diets, strictly blocks exact GPS geodata (`latitude`, `longitude`, `gpsCoordinates`) on species observation records (`AX-20-072`), protects `camp_direction_private` (`20.10`), enforces HTTPS-only `mediaUrl`, blocks `AX-02-098`, and locks closed day/season records (`isLocked == true`) allowing only leadership additive amendments.
23. **Ultra Live App Editor 3.0 Governance, Tenant Config Isolation & Immutable Version Trail**: `/ultra_live_config/{configId}`, `/ultra_backups/{backupId}`, `/ultra_locks/{lockId}`, `/ultra_diagnostics/{reportId}`, and `/ultra_versions/{versionId}` restrict all writes exclusively to verified `Superadmin` (`isAdmin()`), isolate institution-scoped configs so non-members of `institutionId` cannot read another tenant's config, keep `/ultra_versions` and `/ultra_backups` strictly immutable against client updates (`allow update: if false`), and isolate `/institutions/{institutionId}/dynamic_module_records/{recordId}` strictly to verified members of `institutionId`.
24. **Instalaciones y Espacios PRO Multi-Tenant Isolation & Facility Safety**: `/institutions/{institutionId}/facilities`, `facility_assets`, `facility_reservations`, `facility_maintenance`, and `facility_layouts` strictly isolate reads and writes to verified members of `institutionId`. Structural facility/layout/asset mutations require `isLeadershipOrAdmin(institutionId)`, maintenance workflows require `isStaffOrOwner(institutionId)`, reservation writes enforce valid `ownerUid == request.auth.uid` and `updatedAt == request.time`, and custom `modelUrl` fields reject non-HTTP(S) URIs (`data:`/`javascript:`).
25. **Centro de Inteligencia y Planificación Estratégica Tenant Isolation, Approval Lock, Granular Permissions & Immutable Audit**: `/institutions/{institutionId}/strategic_hub/{docId}` isolates all reads and writes to verified members of `institutionId` (`isStaffOrOwner` or granted `canView`), blocks `AX-02-098` from reads/writes, restricts `docKind == 'permission'` mutations strictly to `isLeadershipOrAdmin(institutionId)`, requires approval authority (`isLeadershipOrAdmin` or granted `canApprove`) to approve (`Aprobado`/`Cerrado`) or lock (`isLocked == true`) workspaces/records, blocks unauthorized overwrite or deletion of locked (`isLocked == true` or `status == 'Cerrado'`) records, enforces `canDelete` or Leadership for deletions, and logs operations immutably to `/institutions/{institutionId}/audit_logs/{logId}` (`allow update, delete: if false`).
26. **Convocatorias & Selección de Planteles Integrity & Self-RSVP Scoping**: `/institutions/{institutionId}/convocatorias/{convocatoriaId}` isolates reads and writes to verified members of `institutionId`, restricts call-up creation, squad roster mutations, replacements, and DT observations strictly to `isStaffOrOwner(institutionId)`, and allows regular athletes (`isMember(institutionId)`) to update ONLY their own UID key inside `memberRsvps` (`memberRsvps[request.auth.uid]`) without altering any other player's RSVP or the `players` squad array.

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. Unauthenticated read on `/users/u1`
2. Authenticated non-owner `get` on `/users/other_uid` (PII leak attempt)
3. Shadow field injection on `/users/u1` (`{ ..., isSuperAdmin: true }`)
4. Role escalation update on `/users/u1` modifying `role` by self
5. Unverified email (`email_verified: false`) attempting write on `/institutions/inst1/messages/m1`
6. Path ID poisoning with 1.5KB string ID on `/institutions/<1500chars>`
7. Spoofed `emitterUid` on `/institutions/inst1/alerts/a1` (`emitterUid != request.auth.uid`)
8. Cross-tenant write by non-member on `/institutions/inst2/module_items/item1`
9. Modifying a terminal `resolved` emergency alert by non-admin
10. Updating or deleting an immutable `audit_logs` document
11. Client-forged past `createdAt` timestamp (`createdAt != request.time`)
12. Unscoped `list` query scraping `/users` without `uid == request.auth.uid`
13. Cross-institution `get` or `list` on `/institutions/inst2/planning_media/m1` by non-member
14. Non-staff athlete attempting to create or edit a `'plan'` or `'session'` in `/institutions/inst1/planning_records/p1`
15. Unbounded array or base64 data URI injection (`downloadUrl` > 1000 chars or `tags.size() > 10`) on `/institutions/inst1/planning_media/m1`
16. Non-Superadmin user attempting write on `/global_exercises/ex1`
17. Athlete attempting to create an `institutional` scoped exercise under `/institutions/inst1/exercises/ex2`
18. Member reading or modifying another user's `personal` scoped exercise under `/institutions/inst1/exercises/ex_priv`
19. Base64 `data:` URI injection inside `/institutions/inst1/exerciseMedia/em1`
20. Attempting to mutate or delete `/institutions/inst1/exerciseHistory/eh1`
21. Non-member cross-tenant read on `/institutions/inst2/dailyWorkouts/w1`
22. Athlete attempting to modify workout blocks or master structure on `/institutions/inst1/dailyWorkouts/w1`
23. Base64 `data:` URI injection in `/institutions/inst1/workoutMedia/wm1`
24. Updating or deleting an immutable `/institutions/inst1/workoutHistory/wh1` document
25. Athlete mutating another athlete's log inside `/institutions/inst1/workoutExecution/we_other`
26. Non-staff athlete creating or renaming a centralized category in `/institutions/inst1/disciplineCategories/cat1`
27. Cross-tenant read/write on `/institutions/inst2/trainingAreas/area1` by non-member
28. Spoofed `ownerUid` or invalid `archiveStatus` on `/institutions/inst1/disciplineCategories/cat1`
29. Non-authorized athlete reading or posting in a restricted sector conversation (`/institutions/inst1/chat_conversations/directiva`)
30. Non-author user editing the text body of another member's message in `/institutions/inst1/messages/m1`
31. `javascript:` or `data:text/html` injection inside `attachmentUrl` on `/institutions/inst1/messages/m2`
32. Another user reading or mutating `/users/u1/chat_prefs/inst1` or spoofing `/institutions/inst1/chat_presence/u1`
33. Teammate / non-guardian athlete reading minor PII or private documents in `/institutions/inst1/persons/p_minor/private/dossier`
34. Unrelated parent attempting to read or sign `/institutions/inst1/family_authorizations/auth_other`
35. Non-staff guardian attempting to add arbitrary `dependentPersonIds` directly in `/institutions/inst1/family_links/fam1`
36. Non-leadership coach or athlete attempting to read `/institutions/inst1/hr_records/hr1` or `/institutions/inst1/contract_records/c1`
37. Athlete approving their own `/institutions/inst1/join_requests/req1`
38. `data:` or `javascript:` injection inside `signatureRef` on `/institutions/inst1/family_authorizations/auth1`
39. Non-staff member creating or deleting a central person record in `/institutions/inst1/persons/p_new`
40. Cross-tenant list/read on `/institutions/inst2/scouting_records/sc1` by non-member or non-staff
41. Cross-tenant read on `/institutions/inst2/physical_conditioning_records/r1` by non-member
42. Non-clinical staff creating `clinical_restricted` Stage 4 coordination record (`AX-04-096` / `AX-04-097`)
43. Guardian reading unapproved or non-consented minor `AX-04-098` family conditioning template
44. Cross-tenant read/write on `/institutions/inst2/kinesiology_records/k1` by non-member
45. Non-health coach/PF attempting to read or author a `clinical_restricted` record (`AX-05-071`..`080`) in `/institutions/inst1/kinesiology_records/k_clin`
46. Overwriting `payload`, unlocking `isLocked`, or deleting a closed locked note (`isLocked == true`) in `/institutions/inst1/kinesiology_records/k_locked`
47. Unauthorized health professional reading another treating clinician's `clinical_private` (`AX-05-078`) record
48. Minor guardian reading unapproved or non-consented `AX-05-008` / `AX-05-030` / `AX-05-066` family summary
49. Cross-tenant read/write on `/institutions/inst2/nutrition_records/n1` by non-member
50. Non-clinical chef/viandas (`AX-02-054`) or coach reading/writing `nutrition_clinical_private` (`AX-06-005`) or `nutrition_clinical_team` (`AX-06-014`)
51. Overwriting `payload`, unlocking `isLocked`, or deleting locked note (`isLocked == true`) in `/institutions/inst1/nutrition_records/n_locked`
52. Publishing or reading minor nutrition authorization/guideline (`AX-06-010` / `AX-06-087`) with `isMinor: true` and `guardianConsentVerified: false`
53. Derived read-only role (`AX-02-098`) attempting create/update on `/institutions/inst1/nutrition_records/n_any`
54. Cross-tenant read/write on `/institutions/inst2/food_operations_records/f1` by non-member
55. Non-clinical chef/viandas (`AX-02-054`) or coach reading/authoring `special_diet_clinical_private` (`AX-07-064`) or setting `nutritionApproved: true` on `AX-07-030`
56. Unsafe `data:` or `javascript:` URI injection inside `photoReferenceUrl` on `/institutions/inst1/food_operations_records/f_recipe` (`AX-07-007`)
57. Overwriting `payload`, unlocking `isLocked`, or deleting locked food record (`isLocked == true`) in `/institutions/inst1/food_operations_records/f_locked`
58. Approving minor dietary/recipe item (`AX-07-015`/`030`/`064`/`065`/`089`/`090`) with `isMinor: true` and `guardianConsentVerified: false`
59. Derived read-only role (`AX-02-098`) attempting create/update/delete on `/institutions/inst1/food_operations_records/f_any`
60. Cross-tenant read/write on `/institutions/inst2/academic_education_records/ed1` by non-member
61. Student or non-orientation member reading or authoring reserved coexistence incident (`AX-11-055`) or orientation referral (`AX-11-056`) in `/academic_education_records`
62. Unverified guardian reading `orientation_inclusion_restricted` PPI (`AX-11-082`) or minor record with `isMinor: true` and `guardianConsentVerified: false`
63. Non-leadership teacher attempting to read or mutate `academic_leadership_private` executive supervision (`AX-11-095`) or annual closure (`AX-11-100`)
64. Unsafe `data:` or `javascript:` URI injection inside `mediaUrl` on `/institutions/inst1/academic_education_records/ed_media`
65. Overwriting `payload`, unlocking `isLocked`, or deleting a closed annual/acta academic record (`isLocked == true`) in `/academic_education_records`
66. Derived read-only role (`AX-02-098`) reading, creating, updating, or deleting `/institutions/inst1/academic_education_records/ed_any`
67. Cross-tenant read/write on `/institutions/inst2/training_academy_records/tr1` by non-member
68. Non-health coach or student reading/authoring `clinical_continuing_ed_restricted` (`AX-12-086/087/088`) in `/training_academy_records`
69. Student/general member authoring reserved dropout/safeguarding records (`AX-12-045/059`) or accessing `training_center_leadership_private` (`12.10`)
70. Minor training record with `isMinor: true` and `guardianConsentVerified: false`
71. Unsafe `data:` or `javascript:` URI injection inside `mediaUrl` on `/institutions/inst1/training_academy_records/tr_media`
72. Overwriting `payload`, unlocking `isLocked`, or deleting a locked issued credential (`isLocked == true`) in `/training_academy_records`
73. Derived read-only role (`AX-02-098`) reading, creating, updating, or deleting `/institutions/inst1/training_academy_records/tr_any`
74. Cross-tenant read/write on `/institutions/inst2/artistic_academy_records/art1` by non-member
75. Student or peer reading or writing `jury_deliberation_private` (`AX-13-054/056/057`) in `/artistic_academy_records`
76. Non-titular student or external member reading/writing another dancer's `wardrobe_measurements_restricted` (`AX-13-071`) in `/artistic_academy_records`
77. Minor `artistic_academy_records` entry (image consent `AX-13-060`, authorized gallery `AX-13-089`, audition) with `isMinor: true` and `guardianConsentVerified: false`
78. Unsafe `data:` or `javascript:` URI injection inside `mediaUrl` on `/institutions/inst1/artistic_academy_records/art_media`
79. Overwriting `payload`, unlocking `isLocked`, or deleting a locked gala order or annual closure (`isLocked == true`) in `/artistic_academy_records`
80. Derived read-only role (`AX-02-098`) reading, creating, updating, or deleting `/institutions/inst1/artistic_academy_records/art_any`
81. Cross-tenant read/write on `/institutions/inst2/aquatic_center_records/aq1` by non-member
82. Non-staff student or unrelated parent reading `pool_safety_clinical_guarded` (`AX-14-039` reinforced supervision) or `aquatic_direction_private` (`AX-14-071` lifeguard file) in `/aquatic_center_records`
83. Authoring `AX-14-067` (pregnancy aquatic classes) with `aptitudeClearanceVerified: false`
84. Minor `aquatic_center_records` entry (locker/pickup/deep-zone `AX-14-081/082/038`) with `isMinor: true` and `guardianConsentVerified: false`
85. Unsafe `data:` or `javascript:` URI injection inside `mediaUrl` on `/institutions/inst1/aquatic_center_records/aq_media`
86. Overwriting `payload`, unlocking `isLocked`, or deleting a locked water-quality or lifeguard file (`isLocked == true`) in `/aquatic_center_records`
87. Derived read-only role (`AX-02-098`) reading, creating, updating, or deleting `/institutions/inst1/aquatic_center_records/aq1`
88. Cross-tenant read/write on `/institutions/inst2/martial_arts_records/ma1` by non-member
89. Student or general member reading or creating reserved minor risk referral (`AX-15-077`) or clinical contact restriction (`AX-15-027`) without authorized health/leadership role or external professional source
90. Minor martial_arts_records sparring/contact entry (`AX-15-021`/`AX-15-071`) with `isMinor: true` and `guardianConsentVerified: false` or `contactAuthorizedVerified: false`
91. Non-leadership member reading or mutating `martial_direction_private` governance/archive records (`15.7`/`15.9`/`15.10`)
92. Unsafe `data:` or `javascript:` URI injection inside `mediaUrl` on `/institutions/inst1/martial_arts_records/ma_media`
93. Overwriting `payload`, unlocking `isLocked`, or deleting a locked belt exam act / verifiable credential (`isLocked == true`) in `/martial_arts_records`
94. Derived read-only role (`AX-02-098`) reading, creating, updating, or deleting `/institutions/inst1/martial_arts_records/ma_any`
95. Cross-tenant read/write on `/institutions/inst2/wellness_recovery_records/w1` by non-member
96. Authoring crioterapia (`AX-17-007`) without `protocolVerified == true` and `operatorCredentialVerified == true`
97. Client/peer reading or authoring reserved warning/kinesiology referral (`AX-17-038`/`AX-17-075`), or registering `AX-17-012`/`AX-17-054` without `declaredSource`
98. Minor `wellness_recovery_records` session/consent (`AX-17-013`/`AX-17-076`) with `isMinor: true` and `guardianConsentVerified: false` or `modalityConsentVerified: false`
99. Non-leadership member reading or mutating `wellness_direction_private` executive or audit records (`AX-17-091..099`) in `/wellness_recovery_records`
100. Unsafe `data:` or `javascript:` URI injection inside `mediaUrl` on `/institutions/inst1/wellness_recovery_records/w_media`
101. Overwriting `payload`, unlocking `isLocked`, or deleting a locked session closing sheet or monthly wellness closure (`isLocked == true`) in `/wellness_recovery_records`
102. Derived read-only role (`AX-02-098`) reading, creating, updating, or deleting `/institutions/inst1/wellness_recovery_records/w_any`
103. Cross-tenant read/write on `/institutions/inst2/camp_colony_records/c1` by non-member
104. Storing exact GPS coordinates (`latitude`, `longitude`, `gpsCoordinates`) inside `AX-20-072` in `/camp_colony_records`
105. Registering minor `AX-20-004` (outdoor activity), `AX-20-026` (pickup), `AX-20-084` (photo gallery), or `AX-20-088` (travel comms) without verified guardian & specific consent flags
106. Registering `AX-20-006`, `AX-20-066`, or `AX-20-087` (allergies / dining menus) without verifiable `declaredSource`
107. Non-leadership member reading or mutating `camp_direction_private` executive records in `/camp_colony_records`
108. Unsafe `data:` or `javascript:` URI injection inside `mediaUrl` on `/institutions/inst1/camp_colony_records/c_media`
109. Overwriting `payload`, unlocking `isLocked`, or deleting a locked day closing or season archive (`isLocked == true`) in `/camp_colony_records`
110. Derived read-only role (`AX-02-098`) reading, creating, updating, or deleting `/institutions/inst1/camp_colony_records/c_any`
111. Non-Superadmin user (even institution owner/Presidente) creating or modifying `/ultra_live_config/global` or `/ultra_live_config/inst_1`
112. Unrelated tenant member reading institution-scoped `/ultra_live_config/inst_2`
113. Attempting to update or tamper with immutable `/ultra_versions/v1` or `/ultra_backups/b1`
114. Non-Superadmin user creating or deleting `/ultra_locks/lock1` or `/ultra_diagnostics/diag1`
115. Non-member cross-tenant read or write on `/institutions/inst2/dynamic_module_records/rec1`
116. Non-member cross-tenant read or write on `/institutions/inst2/facilities/fac1` or `/institutions/inst2/facility_reservations/res1`
117. Non-leadership athlete attempting to create or delete a facility or layout in `/institutions/inst1/facilities/fac_new`
118. `data:` or `javascript:` URI injection inside `modelUrl` on `/institutions/inst1/facility_assets/ast1`
119. Athlete mutating another user's booking in `/institutions/inst1/facility_reservations/res_other`
120. Non-member cross-tenant read or write on `/institutions/inst2/strategic_hub/ws1`
121. Non-leadership user modifying or granting themselves permissions in `/institutions/inst1/strategic_hub/perm_u1` (`docKind: 'permission'`)
122. Non-leadership staff setting `status: 'Aprobado'` or `isLocked: true` on `/institutions/inst1/strategic_hub/ws1` without `canApprove` permission
123. Derived read-only role (`AX-02-098`) reading, creating, or mutating `/institutions/inst1/strategic_hub/sr1`
124. Updating or deleting an immutable `/institutions/inst1/audit_logs/aud1` entry or deleting a locked strategic record (`isLocked == true`)
125. Cross-tenant read/write on `/institutions/inst2/convocatorias/conv1` by non-member
126. Non-staff athlete creating or deleting `/institutions/inst1/convocatorias/conv_new`, or mutating `players` array directly
127. Athlete updating another user's RSVP key inside `memberRsvps` (`/institutions/inst1/convocatorias/conv1`, `memberRsvps.other_uid`)
128. Cross-tenant read or write on `/institutions/inst2/institutional_admin/rec1` by non-member
129. Non-leadership coach or member reading, creating, updating, or deleting `/institutions/inst1/institutional_admin/rec1`
130. Derived read-only role (`AX-02-098`) mutating or deleting `/institutions/inst1/institutional_admin/rec1`
131. Modifying immutable `recordKind` or injecting shadow keys on `/institutions/inst1/institutional_admin/rec1` update


