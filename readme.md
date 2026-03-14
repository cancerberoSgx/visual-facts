# instructions

cd backend; docker compose up; npm run dev
cd frontend; npm run dev



# initial ideas: 

proyecto ia

ver conceptos y relaciones de IA visualmente en forma de grafo

concepto, relación, por ej, "silk" -> global_production_% : 40% -> "china"

user asks gpt to generate a list of concepts, for example, "rare earth minerals" nodes
user ask llm to generate a list of "rare earth minerals country producers nodex
generate relationship:
 * for each country c:
   * for each rare re. 
    create a relationship "$c global production percentage of rare earth minerals $ce"

it display a graph with country nodes on the left, rare earth minerals at the right and display all relationships, perhaps +width of the row according to percentage. if I click a country it selects RE nodes with circle radio reflecting its global production

I can multiple select countries

if I click 1 or more rare earth ir render countries with different node-circle radio according 


ejemplo 2: 
create list of pasos de transportes importantes, ej ormuz, panama, etc
para cada paso de lista1, enumerar los goods que pasan mas importantes, ej petroleo, fertizliers, food, etc
para cada lista1, cerar una relación de porcentaje mundial de paso para cada lista2


persona 1: creador: 

ask llm: 
  * crear lista: listar metales raros
  * generate descriptions: para cada metal raro, dime para qué sirven y que rol cumple en esa tecnología, ej, litio, baterias, para q no se degrade almacenaje
  * publicar 
  * crear 

persona 2: lector:
 * veo una grafica / grafo que comienza por los metales raros, asociados a tecnologías (nodos)
 * los nodos están unidos por relaciones ("se usa para fabricar")
 * si clickeo los nodos me da una descripcion del metal raro y de las tecnologias
 * si clickeo las relaciones me explica para que sirven en la tech, proceso/refinamiento, etc
 * los nodos son mas pequeños o mas grandes cuantas mas relaciones tienen.





prompts

create a typescript