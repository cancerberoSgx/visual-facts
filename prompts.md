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

p4: 

don't mark concepts with "type" (node or relationship). concepts can be used both as nodes or relationships at the same time. Delete the attribute concepts.type from db and endpoints and UI
in spaces->edges allow to select any node as "relationship"

# lists

implement the concept of lists as described below:
a space can contain lists (lists of nodes and relationships) a list can be part of several spaces
a concept (node or relationship) is associated to one or more lists
users can create, delete, edit, delete spaces lists if they are owners
users can admin the list of concepts, nodes and relationships associated with a list (add, remove) (only owners)
in the spaces screen user can see their list (list of lists) (add, delete, edit). clicking alist takes to list-edit screen
list-edit screen allows to administer concepts and relationships inside that list
tasks:
implement db, endpoints for lists as described above
implement ui as described above

p2: 
in the spaces -> lists, when I click a list I'm taken to the list-screen that display current concepts inside
if owner I'm able to add new concepts, relationships, or delete them from the list

P3: 
in list details, when adding a relationship, it must also add relationship source and dest nodes if not in in list already

# node list generation

a users have an openAiApiKey field in which they can store their openai api keys
openai or other llm services are used to intelligently generate list of concepts, for example:
  * users are able to view/edit their openAiApiKey
  * user can generate a new list "rare-earth-minerals by using  an ai prompt "display a list of the 20 most used rare-earth minerals" with text and descriptions"
  * the lists have a metadata field that will stores the generation mechanism: for example:  llm: openai, prompt: $PROMPT (jsonb)
  * implement a openai list generation tool that calls a prompt like that and formats to json response Array<{name: string, description: string}>
    * the tool then parses response and generate list nodes accordintly
    * list-generation-tools will be stored as code - not in db - example tool: name: openai-concept-generation-tool-1 
    * tool name: openai-concept-generation-tool-1  reveives a prompt like "display a list of the 20 most used rare-earth minerals" and returns Array<{name: string, description: string}>
  * there's an POST /action/$actionName endpoint , the body is the user's prompt entered
 * UI: The +add list button have the option of using the list-generation-tool openai-list, in that case opens a modal asking for the prompt, executes the tool. It executes POST /actions/openai-concept-generation-tool-1 

# concepts and list description

 * all concepts and relationship have a description column. Add it in db, endpoints and UI when editing a list
 * UI: there's a concept edit view. User's can access it by clicking a concept both from spaces->concepts or spaces->list[0]->click-concept. From this view users can edit and view concepts names and descriptions. Only owner users can edit. 
 * UI: there'a relation ship view which allows to view or edit (only owner user) a relationship. It shows / edits source concept, target concept, relationship concept, description
 * lists also have a column description. There's a list edit screen that allows to view or edit (owner only) list name and description. This screen is shown when user clicks a list in the spaces->list list

p2: 
spaces have also a description, add db column, update endpoints and update UI so we can edit spaces description and name

# choose graph visualization library (no code)

we want to display concepts graphs in different ways. Which UI library would you recommend taking into account that: 
 * we want to display graphs primarily, but also charts
 * graphs nodes and relationships should be fully customizable, nodes and relationships  shape, size, color and typography fully customizable.
 * also we would like to support big graph exploring with nice auto-layout

p2: I want to implement documents renderers over the data for example: 
 * graphs with custom node styles and specially custom relationship / edges with arrow custom styles, interaction, fully custom edge labels
    * interation is very important, users should be able to interact with different aprts of the nodes and edges (like edge start, edge end, edge label component)
 * data charts like pie chart, line bar, etc.
so should I use react-flow only for graphs and pick other libraries for charts ? 

option 1: use react-flow for graphs and other for other visualizatoins:
  Yes, React Flow for graphs and a separate chart library for charts is the right split. They solve fundamentally different problems.
  For charts
  Recharts is the natural fit for your stack:
  - Built on D3 + React, fully declarative
  - All standard chart types (line, bar, pie, area, scatter, radar)
  - Customizable via React components (custom tooltips, labels, ticks)
  - Small API surface, easy to learn

OPTION 2: use d3 for everything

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

