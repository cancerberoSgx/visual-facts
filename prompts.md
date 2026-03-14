I'm implemented a full stack node.js express react application, in backend and frontend. I need to scaffold exactly the same as the project in folder /home/sg/sources/my-docs

I want to use the same backend, sql postgres, migrations, apidocs, tests and route, service, repository architecture as /home/sg/sources/my-docs/backend and the same frontend libraries as in /home/sg/sources/my-docs/frontend

I need you to remove every feature like documents and lists, and only retain the "users" functionality: users, roles, auth, register, etc so I can get started from scratch my new project. 

So remove every feature that is not "users" related. I can only register or login and see only my account info and an empty main screen. You must do this both in backend and frontend


response: 

The scaffold is complete and compiles cleanly. Here's what was created:                                                                                                              
                                                                  
  Backend (backend/)                                                                                                                                                                   
   
  ┌─────────────────────────────────────┬──────────────────────────────────────────────────────────────────────────┐                                                                   
  │                File                 │                                 Purpose                                  │
  ├─────────────────────────────────────┼──────────────────────────────────────────────────────────────────────────┤
  │ src/index.ts                        │ Entry point                                                              │
  ├─────────────────────────────────────┼──────────────────────────────────────────────────────────────────────────┤
  │ src/app.ts                          │ Express setup (auth, account, admin routes only)                         │
  ├─────────────────────────────────────┼──────────────────────────────────────────────────────────────────────────┤
  │ src/db.ts                           │ PostgreSQL pool + migration runner (DB: visual_facts)                    │
  ├─────────────────────────────────────┼──────────────────────────────────────────────────────────────────────────┤
  │ src/auth.ts                         │ JWT sign/verify + requireRole middleware                                 │
  ├─────────────────────────────────────┼──────────────────────────────────────────────────────────────────────────┤
  │ src/errors.ts                       │ AppError class                                                           │
  ├─────────────────────────────────────┼──────────────────────────────────────────────────────────────────────────┤
  │ src/enums.ts                        │ UserRole only                                                            │
  ├─────────────────────────────────────┼──────────────────────────────────────────────────────────────────────────┤
  │ src/routes/authRoutes.ts            │ POST /auth, POST /register                                               │
  ├─────────────────────────────────────┼──────────────────────────────────────────────────────────────────────────┤
  │ src/routes/accountRoutes.ts         │ GET/PUT/DELETE /me                                                       │
  ├─────────────────────────────────────┼──────────────────────────────────────────────────────────────────────────┤
  │ src/routes/adminRoutes.ts           │ GET/PUT/DELETE /admin/users/* (users only)                               │
  ├─────────────────────────────────────┼──────────────────────────────────────────────────────────────────────────┤
  │ src/services/authService.ts         │ login, register, getMe, changePassword, deleteAccount (no list creation) │
  ├─────────────────────────────────────┼──────────────────────────────────────────────────────────────────────────┤
  │ src/repositories/usersRepository.ts │ User DB ops                                                              │
  ├─────────────────────────────────────┼──────────────────────────────────────────────────────────────────────────┤
  │ src/repositories/adminRepository.ts │ Paginated users + setRole (no docs/lists)                                │
  ├─────────────────────────────────────┼──────────────────────────────────────────────────────────────────────────┤
  │ migrations/001_create_users.sql     │ Users table with created_at, seeds admin@example.com / password (root)   │
  ├─────────────────────────────────────┼──────────────────────────────────────────────────────────────────────────┤
  │ test/auth.test.ts                   │ Auth integration tests                                                   │
  ├─────────────────────────────────────┼──────────────────────────────────────────────────────────────────────────┤
  │ scripts/generate-apidocs.ts         │ Swagger UI generator                                                     │
  ├─────────────────────────────────────┼──────────────────────────────────────────────────────────────────────────┤
  │ docker-compose.yml                  │ Postgres service (visual_facts DB)                                       │
  └─────────────────────────────────────┴──────────────────────────────────────────────────────────────────────────┘

  Frontend (frontend/)

  ┌───────────────────────────────────┬───────────────────────────────────────────────────────┐
  │               File                │                        Purpose                        │
  ├───────────────────────────────────┼───────────────────────────────────────────────────────┤
  │ src/App.tsx                       │ Routes: /, /login, /register, /account, /admin/users* │
  ├───────────────────────────────────┼───────────────────────────────────────────────────────┤
  │ src/store.ts                      │ Zustand auth store (persisted)                        │
  ├───────────────────────────────────┼───────────────────────────────────────────────────────┤
  │ src/api.ts                        │ Auth + account + admin users API calls only           │
  ├───────────────────────────────────┼───────────────────────────────────────────────────────┤
  │ src/enums.ts                      │ UserRole only                                         │
  ├───────────────────────────────────┼───────────────────────────────────────────────────────┤
  │ src/components/Layout.tsx         │ Sidebar: Home, Account, Sign out, Admin > Users       │
  ├───────────────────────────────────┼───────────────────────────────────────────────────────┤
  │ src/components/AuthForm.tsx       │ Login/register form (navigates to /)                  │
  ├───────────────────────────────────┼───────────────────────────────────────────────────────┤
  │ src/components/HomePage.tsx       │ Empty welcome screen                                  │
  ├───────────────────────────────────┼───────────────────────────────────────────────────────┤
  │ src/components/AccountPage.tsx    │ Account info, change password, delete account         │
  ├───────────────────────────────────┼───────────────────────────────────────────────────────┤
  │ src/components/AdminUsersPage.tsx │ Paginated users table with role management            │
  ├───────────────────────────────────┼───────────────────────────────────────────────────────┤
  │ src/components/Pagination.tsx     │ Pagination component                                  │
  └───────────────────────────────────┴───────────────────────────────────────────────────────┘



# future 



# initial model prompt wip

application model and use cases

context

We want to visualize relationships between concepts. 
users create concepts (nodes)

Concepts will be most commonly created by consulting openai or other llm, 
for example, "list 20 most known rare earth minerals". 
Concepts are associated with one or more "lists" (list of concepts) - so user can have a list1 with certain concepts and list2

then users can create another list concepts consulting using llm and referencing an existing list, for example, for each rare earth minerals in $list1, 

create another list of "countries" (concept) that are in the top 5 producers of X rare earth mineral
 * this will trigger the creation of N "countries" concepts nodes and also create the relationship concept "rare-earth-mineral-producer"
 
concepts can be associated to other concepts in a relationships table, as if they were a graph. so we want to concepts (nodes) and relationships (through nodes) so we can easily retrieve as a graph

users can manually add/edit/remove any concept, even relationship concepts

tasks:

 * let the user create/edit/remove/listing lists of concepts, endpoint /api/lists. There's a edit-list page that shows list details and the list of concepts inside it. A list has a "name" and "description" besides contained concepts.
 * let the user see all concepts inside a list, a particular list concepts, and edit/remove/create new concepts and add them to lists
there is a concept-edit page to crate/edit/view a concept. It must shown which list contains this concept.
let the user add a relationship between concept A and B. The relationship is also associated with a concept, relationhip_type (string) and some relationship_params (arbitraty data)
user A cannot see user's B lists. root user can see all lists. 
user A cannot see user's B concepts. root user can see all concepts. 
user A cannot see user's B relationships. root user can see all relationships. 

