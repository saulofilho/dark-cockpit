// What is written behind the door, in both languages: [English, Portuguese]. The last number is how many chapters the guide has.
export const FLEET = [
  { title: ['Airliners', 'Aviões de linha'], list: [
    ['a320', 'Airbus A320', ['Start here if it is your first cockpit. The computers hold your hand, and dark means well.', 'Comece por aqui se é a sua primeira cabine. Os computadores ajudam, e apagado quer dizer que está bem.'], 13],
    ['b738', 'Boeing 737-800', ['You connect everything yourself, and the levers move on their own.', 'Você liga tudo à mão, e as manetes andam sozinhas.'], 13],
    ['e190', 'Embraer E190', ['Almost everything is automatic, and the colour tells you who is in command.', 'Quase tudo é automático, e a cor diz quem está no comando.'], 13]] },
  { title: ['Military', 'Militares'], list: [
    ['f14', 'F-14A Tomcat', ['Needles instead of colour screens, wings that move, and a ship to land on.', 'Ponteiros no lugar de telas coloridas, asas que se mexem e um navio para pousar.'], 14],
    ['rio', 'F-14A Tomcat, RIO', ['The back seat, with no stick at all. You work the radar, find who is out there, and tell the pilot where to go.', 'O assento de trás, sem manche nenhum. Você cuida do radar, descobre quem está lá fora e diz ao piloto aonde ir.'], 17],
    ['a29', 'A-29 Super Tucano', ['One propeller, one engine, one pilot. The speed is always yours.', 'Uma hélice, um motor, um piloto. A velocidade é sempre com você.'], 30],
    ['f5', 'F-5E Tiger II', ['Two small engines with afterburners, no autopilot, and a parachute to stop.', 'Dois motores pequenos com pós-combustão, nenhum piloto automático e um paraquedas para frear.'], 15],
    ['m3', 'Mirage III', ['A triangle with one big engine, a throttle that twists, and a panel that speaks French.', 'Um triângulo com um motor grande, uma manete que gira e um painel que fala francês.'], 16]] },
];
// not in any manual, and not counted with the others
export const CHART = { title: ['Out of the cockpit', 'Fora da cabine'], name: ['Fly over the map', 'Voar sobre o mapa'], line: ['Rio de Janeiro as an old paper map in relief. Take off from Santos Dumont, find twelve places, land at either airport.', 'O Rio de Janeiro como um mapa antigo em relevo. Decole do Santos Dumont, ache doze lugares e pouse em um dos dois aeroportos.'] };
export const EXTRA = { title: ['Just for fun', 'Só pela brincadeira'], name: ['Flying saucer', 'Disco voador'], line: ['The classic oval one. It counts in sixes, turns 90° at once, and borrows a cow.', 'O oval, bem clássico. Conta de seis em seis, faz curva de 90° na hora e pega uma vaca emprestada.'] };
export const TEXT = {
  enter: ['Open the door', 'Abrir a porta'], hello: ['Welcome aboard', 'Boas-vindas a bordo'],
  what: ['This is a place to learn how to read a cockpit and how to use it. The panels are drawn in pixel art, and they work: switches switch, needles move, engines start.', 'Aqui você aprende a ler uma cabine de avião e a mexer nela. Os painéis são em pixel art e funcionam: as chaves ligam, os ponteiros andam, os motores dão partida.'],
  name: ['The first thing to learn is an Airbus idea, the dark cockpit: when all is well, the lights are out. If something is lit, it wants you to look.', 'A primeira lição é uma ideia da Airbus, a cabine apagada: se está tudo bem, as luzes ficam apagadas. Se algo acende, é para você olhar.'],
  ways: [[['Guide', 'Guia'], ['One control at a time. It waits while you use it.', 'Um comando por vez. Ele espera você mexer.']], [['Read', 'Ler'], ['Click anything to learn what it is.', 'Clique em qualquer coisa para saber o que é.']], [['Fly', 'Voar'], ['Choose a situation and take the controls.', 'Escolha uma situação e assuma os comandos.']], [['Test', 'Testar'], ['Ten questions, or a real job without help.', 'Dez perguntas, ou uma tarefa de verdade sem ajuda.']], [['Book', 'Livro'], ['Speeds, checklists, drawings and your own landings.', 'Velocidades, listas, desenhos e os seus pousos.']]],
  never: ['Never flown before?', 'Nunca voou?'], course: ['Eleven short lessons in the A-29, from what holds an aeroplane up to your first flight alone. One step at a time, and nothing to know beforehand. Then six more for wind, rain, night and fog.', 'Onze lições curtas no A-29, do que segura um avião no ar até o seu primeiro voo sozinho. Um passo por vez, sem precisar saber nada antes. Depois, mais seis para vento, chuva, noite e neblina.'], begin: ['Start the course', 'Começar o curso'],
  of: ['chapters done', 'capítulos feitos'], legal: ['For study only, not for flight training. Not made by or connected to any manufacturer, airline or air force.', 'Só para estudo, não para treinamento de voo. Sem ligação com fabricantes, companhias aéreas ou forças aéreas.'],
};
