# Spécification de sécurité Firestore — ESP MVP

## 1. Invariants de données et d'accès
1. **Administrateur exclusif** : seul le compte Google vérifié `mbiadjeukarlanthony@gmail.com` (`request.auth.token.email_verified == true`) possède le privilège `isAdmin()`.
2. **Catalogue public en lecture seule** : `practicalCourses`, `mentors` et `newsItems` sont lisibles publiquement pour que les testeurs puissent découvrir l'application immédiatement, mais toute création, modification ou suppression est réservée à `isAdmin()`.
3. **Confidentialité des réservations (`bookings`)** : un utilisateur vérifié ne peut créer que sa propre réservation (`userId == request.auth.uid`), au statut initial `'Confirmée'`, ne peut lire/lister que ses propres réservations (`resource.data.userId == request.auth.uid`), et ne peut que l'annuler (`status` -> `'Annulée'`, état terminal verrouillé). L'admin peut lire et gérer toutes les réservations.
4. **Isolation des profils (`users`)** : aucune donnée PII (`email`, `phone`, `address`) n'est stockée dans `/users/{userId}`. Aucun champ `role` ou `isAdmin` n'est autorisé. Seuls le propriétaire vérifié (`userId == request.auth.uid`) et l'admin peuvent lire le document ; seul le propriétaire peut créer/mettre à jour son propre document (sans modifier `uid` ni `createdAt`).
5. **Protection des ID et des tailles** : chaque document ID ciblé en `get`/`create`/`update`/`delete` est validé par `isValidId()`. Tous les strings et listes possèdent des limites strictes `.size()`. Les horodatages `createdAt` / `updatedAt` sont validés via `request.time`.

## 2. Les 12 scénarios d'attaque (« Dirty Dozen »)
1. **Usurpation admin (email non vérifié)** : `{ email: "mbiadjeukarlanthony@gmail.com", email_verified: false }` tente `create /practicalCourses/c1` → **PERMISSION_DENIED**.
2. **Écriture catalogue par un testeur** : utilisateur Google lambda vérifié tente `delete /practicalCourses/pc-react` → **PERMISSION_DENIED**.
3. **Champ fantôme (« Shadow Field »)** : utilisateur tente `create /users/{uid}` avec `{ ..., isAdmin: true }` → **PERMISSION_DENIED**.
4. **Usurpation d'identité dans une réservation** : utilisateur A tente `create /bookings/b1` avec `{ userId: "USER_B", ... }` → **PERMISSION_DENIED**.
5. **Lecture globale des réservations** : utilisateur A tente `list /bookings` sans clause `where('userId', '==', uidA)` → **PERMISSION_DENIED**.
6. **Réouverture d'une réservation annulée** : utilisateur A tente `update /bookings/b1` (déjà `'Annulée'`) vers `'Confirmée'` → **PERMISSION_DENIED**.
7. **Manipulation du prix ou du tuteur lors d'une annulation** : utilisateur A tente `update /bookings/b1` en changeant `priceEur: 0` → **PERMISSION_DENIED**.
8. **ID empoisonné** : `create /bookings/<200 chars with $/%/spaces>` → **PERMISSION_DENIED**.
9. **Liste non bornée** : `create /users/{uid}` avec `enrolledCourseIds` de 100 éléments → **PERMISSION_DENIED**.
10. **Faux timestamp** : `create /bookings/b1` avec `createdAt` antidaté → **PERMISSION_DENIED**.
11. **Modification du champ immuable `createdAt` ou `uid`** : `update /users/{uid}` modifiant `uid` → **PERMISSION_DENIED**.
12. **Écrasement du profil d'un autre utilisateur** : utilisateur A tente `update /users/{uidB}` → **PERMISSION_DENIED**.
