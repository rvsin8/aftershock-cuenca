# Aftershock · Cuenca 3.0.0 · Bajo la lluvia preview

## Credits and geographic data

Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). The projected databases **mapped.json**, **relations.json**, **district.json**, **walkmesh-data.json** and **walkmesh-links.json** are distributed under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). They derive from the [central Cuenca extract](https://api.openstreetmap.org/api/0.6/map?bbox=-79.0058,-2.8986,-79.0031,-2.8966) and a [broader district extract](https://api.openstreetmap.org/api/0.6/map?bbox=-79.0085,-2.9009,-79.0012,-2.8948). These were filtered for streets, paths, land use and building footprints. Courtyard outlines also use OpenStreetMap relations 14387891 and 18470203. The navigation files combine projected geometry with game-specific walkable cells and links. Each coordinate pair is in local meters, south across the nave first and east along the nave second. The files can be read directly. The included data is a snapshot. Live data may change.

Map references include [Catedral Nueva](https://www.openstreetmap.org/way/1081353723), [Parque Abdón Calderón](https://www.openstreetmap.org/way/302980838) and [El Sagrario](https://www.openstreetmap.org/way/252683990). Visual references for the original modeled details include [the park](https://commons.wikimedia.org/wiki/File:Parque_Abd%C3%B3n_Calder%C3%B3n.jpg), [the monument](https://commons.wikimedia.org/wiki/File:Monumento_Abdon_Calderon.jpg), [Seminario San Luis](https://commons.wikimedia.org/wiki/File:Cuenca_Seminario_San_Luis_and_Calle_Benigno_Malo_seen_from_the_south.jpg), [El Sagrario](https://commons.wikimedia.org/wiki/File:Cuenca_Old_Cathedral_seen_from_the_west.jpg) and [the former courthouse](https://commons.wikimedia.org/wiki/File:Cuenca_Palacio_de_Justicia_seen_from_the_northwest.jpg). Reference photographs are not included in the game.

The flower market follows [Plaza de las Flores](https://www.openstreetmap.org/way/567060337), [El Carmen de la Asunción](https://www.openstreetmap.org/way/699286484) and the [convent courtyard](https://www.openstreetmap.org/relation/18470203). Additional visual references include [the sanctuary from the northwest](https://commons.wikimedia.org/wiki/File:Cuenca_Santuario_Mariano_seen_from_the_northwest.jpg) and [the market](https://commons.wikimedia.org/wiki/File:Plaza_de_las_Flores,_Cuenca_-_Ecuador.JPG). The close-up inscriptions, flowers, altar vessels, ceramics, food and postcard were made for the game.

The San Francisco area uses the footprints for [the church](https://www.openstreetmap.org/way/673333866), [Pasaje León](https://www.openstreetmap.org/way/1184053927), [the fountain](https://www.openstreetmap.org/way/1081353739) and nine market islands (OpenStreetMap ways 1188758461 through 1188758469). See the [square](https://commons.wikimedia.org/wiki/File:Plazoleta_e_Iglesia_San_Francisco_en_una_fr%C3%ADa_ma%C3%B1ana_de_la_ciudad_de_Cuenca.jpg) and [church](https://commons.wikimedia.org/wiki/File:Iglesia_de_San_Francisco_desde_la_esquina_de_las_calles_Padre_Aguirre_y_Presidente_C%C3%B3rdova.jpg) references. The arcade interior, shop displays, brass hummingbird, ceramics and fountain choreography were designed for the game.

Three.js is distributed under the MIT License. Barlow and Barlow Condensed are distributed under the SIL Open Font License. The complete notices appear at the end of the standalone game.

Full notices for Three.js, Barlow, Barlow Condensed and the build tool esbuild are included in the licenses folder. Retain the notices and attribution when redistributing their respective components. The Open Database License applies to the geographic databases listed above.

## Scanned surface materials

The route above Santa Ana uses surface scans by [ambientCG](https://ambientcg.com), released under [CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/) ([ambientCG license](https://docs.ambientcg.com/license/)). Attribution is not required and is given here for provenance.

| Material | Used for | Obtained from |
| --- | --- | --- |
| [Wood092](https://ambientcg.com/a/Wood092) | Scaffold boards | [fps-asset-kit](https://github.com/petroulacl/fps-asset-kit) at a19b7458 |
| [Concrete034](https://ambientcg.com/a/Concrete034) | Stone trim, mortar and brick faces | fps-asset-kit at a19b7458 |
| [Metal063](https://ambientcg.com/a/Metal063) | Rails, posts and safety tread | fps-asset-kit at a19b7458 |
| [Rock058](https://ambientcg.com/a/Rock058) | Garden stones, falling debris, wear | fps-asset-kit at a19b7458 |
| [Ground037](https://ambientcg.com/a/Ground037) | Moss and bare soil in the gardens | fps-asset-kit at a19b7458 |
| [Grass004](https://ambientcg.com/a/Grass004) | Lawns | [fps-buildings-env-kit](https://github.com/petroulacl/fps-buildings-env-kit) at 1dd8e932 |

The files came from these public GitHub copies, which state the same source and license. They were not compared with the downloads on ambientcg.com. The maps in **art/descent** are derived from them by **bake/descent.py**: cropped, recolored, blended and packed. The leaf sheet in that folder contains no third-party image. The stone and grass models are generated in code.

## Original game material

The 3D models and animations are constructed in code. Surface textures are original except for the scans listed above. Runtime artwork includes generated cover, sky and fictional character imagery and in-engine views. Music and sound effects were synthesized for the game. The third-party licenses do not grant rights to the original code, artwork or music. This package makes no additional license grant for that material.

The rainy balcony, character, storefronts, vehicle geometry and ambient sounds were constructed in code for this preview. The four lluvia images in the art folder are frames rendered from the game. No frames, audio or models from the reference video are bundled.
