# Firestore Schema - DLTitans Project

## users
- displayName: string
- email: string
- phone: string
- householdId: string
- roles: string[] ("resident" | "guard" | "admin")
- createdAt: timestamp

## households
- flatNo: string
- members: string[] (userIds)

## visitors
- name: string
- phone: string
- purpose: string
- hostHouseholdId: string
- status: string ("pending" | "approved" | "denied" | "checked_in" | "checked_out")
- approvedBy: string (userId)
- approvedAt: timestamp
- createdAt: timestamp

## events (audit log)
- type: string ("approval" | "checkin" | "checkout" | "role_change")
- actorUserId: string
- subjectId: string
- payload: map
- ts: timestamp
