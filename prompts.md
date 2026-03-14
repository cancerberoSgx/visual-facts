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


# user spaces and lists

Users are associated with one or more "spaces". The relationship between users and spaces has a mode which can be "owner", "guess"

 * root user are owners of all spaces
 * only owner users can delete or edit the space. 
 * owner users can edit the list of space's users (add, remove users)
   * when a user is added to a space it sees it automatically (no confirmation)
 * any user can add a new space and they will be owners

tasks: 
 * implement api endpoints for spaces and spaces-users
 * all users starts with a "default" space. When a new user is created, a default spaces is created for them (owners)
 * implement the UI for all of this. There's a spaces screen accesible from the menu and it will be shown where today it says "welcome"


p2: 
 * UI: router: The list of spaces have a route /spaces
 * UI: there's a space details view, currently empty (content to be added)
 * UI: when I click a space in the space list i'm taken to space details


# public & private spaces

spaces can be public or private. 
If public anyone can see space details, elements inside
users have the possibilty to see their own spaces or search for other users public spaces
by default spaces are private
implement this both in db, endpoints and UI
The motivation here is collaboration. Users will be defining some semantics on their public spaces so others can easily search for concepts/elements in their public spaces and reuse them

# graph

Context: 
Our application tries to be a concept relationship visualizer, mostly in the form of a graph of concepts. 
The most important model in this app is "concept" which is the base to model a graph. graph nodes are concepts, but also graph relationships/edges are also associated with concepts and have metadata.
So the document is a graph which relationships are associated with other concepts. Both nodes and relationships (concepts) support metadata. 

Tasks:
 * Implement concepts and graph relationships in db, and endpoints
 * UI: in their spaces, users can manually create new concepts and new relationships easily. 
 * UI: User's can see all their concepts and relationships in a data-table with name search, filter (node, relationship), createdAt . Later this will be able to see visually
Notes: 
 * graphs will rarely be bigger than 10K nodes, use postgres to model the graph
 * don't add any UI visual graph library or graph representation just yet

p2:
Context:
owner users can administer nodes and new relationships. 
Tasks: 
 * save author_id (users fk) in both concepts and concept_edges
 * define endpoints to create and delete nodes and relationships (owner user only)
 * define endpoints to edit nodes and relationships (owner user only)
 * define UI for node and relationship creation, edit and deletion. On the relationship UI creation they can create inline a new node to associate to the relationship and then finish the relationship creation process.

p3:
fix issue: in spaces -> concepts  "search" button for "all types" sends type=undefined and make the endpoint don't return any results

in the UI when I click 
# future 

idea: 
 * **spaces** have concepts (nodes and relationships)
 * **lists** are used to create and group concepts. List belong to a space and user author
 * **documents** is a visualization of nodes and relationships, for example a visual graph. a document belong to a space and user author. 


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

