const SUPABASE_URL = 'https://mmidjicpgwjvkinicehq.supabase.co'; 
const SUPABASE_KEY = 'sb_publishable_6-FVTemzH-I3atkam6OxDQ_BTgu0Dcl';
const _supabase = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

let currentPlate = "";
let selectedDateStr = "";
let db = {}; 
let currentMonth = new Date().getMonth();
let currentYear = new Date().getFullYear();

// 1. BUSCA DADOS DO BANCO
async function carregarDadosDoBanco() {
    const { data, error } = await _supabase.from('agendamentos').select('*');
    if (error) return console.error('Erro ao buscar dados:', error);

    db = {};
    data.forEach(reg => {
        if (!db[reg.placa]) db[reg.placa] = {};
        db[reg.placa][reg.data_completa] = reg;
    });
    renderCalendar();
}

// 2. CONTROLE DE TELAS
function selectPlate(plate) {
    currentPlate = plate;
    document.getElementById('calendar-title').innerText = `Veículo: ${plate}`;
    showCalendar();
    carregarDadosDoBanco();
}

function showPlates() {
    document.getElementById('view-plates').classList.remove('hidden');
    document.getElementById('view-calendar').classList.add('hidden');
    document.getElementById('view-form').classList.add('hidden');
}

function showCalendar() {
    document.getElementById('view-plates').classList.add('hidden');
    document.getElementById('view-calendar').classList.remove('hidden');
    document.getElementById('view-form').classList.add('hidden');
    renderCalendar();
}

// 3. RENDERIZAÇÃO DO CALENDÁRIO
function renderCalendar() {
    const grid = document.getElementById('calendar-days');
    const title = document.getElementById('calendar-month-year');
    grid.innerHTML = "";
    
    const meses = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
    title.innerText = `${meses[currentMonth]} ${currentYear}`;

    const firstDay = new Date(currentYear, currentMonth, 1).getDay();
    const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();

    for(let i=0; i<firstDay; i++) grid.appendChild(document.createElement('div'));

    for (let i = 1; i <= daysInMonth; i++) {
        const dateStr = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
        const dayDiv = document.createElement('div');
        const info = db[currentPlate] ? db[currentPlate][dateStr] : null;
        
        let status = 'available';
        if (info) {
            const agora = new Date();
            const [h, m] = info.horario_fim.split(':');
            const dataFim = new Date(currentYear, currentMonth, i, h, m);
            // Fica verde apenas se o horário de término já passou
            status = agora > dataFim ? 'available' : 'booked';
        }

        dayDiv.className = `day ${status}`;
        dayDiv.innerText = i;
        dayDiv.onclick = () => {
    dayDiv.classList.add('clicked');
    setTimeout(() => dayDiv.classList.remove('clicked'), 150);
    handleDayClick(dateStr, info);
};
        grid.appendChild(dayDiv);
    }
}

// 4. CLIQUE NO DIA (CANCELAR OU AGENDAR)
async function handleDayClick(dateStr, info) {
    if (info) {
        // Se estiver vermelho (horário ainda não passou), pergunta se quer cancelar
        const agora = new Date();
        const [h, m] = info.horario_fim.split(':');
        const [ano, mes, dia] = dateStr.split('-');
        const dataFim = new Date(ano, mes - 1, dia, h, m);

        if (agora < dataFim) {
            const confirmar = confirm(`Veículo ${currentPlate} reservado por ${info.nome}.\nDeseja CANCELAR o agendamento?`);
            if (confirmar) deletarAgendamento(info.id);
            return;
        }
    }
    
    // Se estiver disponível, abre o formulário
    selectedDateStr = dateStr;
    document.getElementById('selected-date-display').innerText = dateStr.split('-').reverse().join('/');
    document.getElementById('view-calendar').classList.add('hidden');
    document.getElementById('view-form').classList.remove('hidden');
}

// 5. SALVAR E DELETAR NO SUPABASE
async function confirmSchedule() {
    const payload = {
        placa: currentPlate,
        data_completa: selectedDateStr,
        nome: document.getElementById('nome').value,
        matricula: document.getElementById('matricula').value,
        horario_inicio: document.getElementById('hora_inicio').value,
        horario_fim: document.getElementById('hora_fim').value,
        destino: document.getElementById('destino').value
    };

    if(!payload.nome || !payload.matricula) return alert("Preencha Nome e Matrícula.");

    const { error } = await _supabase.from('agendamentos').insert([payload]);
    if (error) alert("Erro ao salvar: " + error.message);
    else {
        alert("Agendado com sucesso!");
        document.getElementById('schedule-form').reset();
        await carregarDadosDoBanco();
        showCalendar();
    }
}

async function deletarAgendamento(id) {
    const { error } = await _supabase.from('agendamentos').delete().eq('id', id);
    if (error) alert("Erro ao cancelar.");
    else carregarDadosDoBanco();
}

function changeMonth(step) {
    currentMonth += step;
    if (currentMonth > 11) { currentMonth = 0; currentYear++; }
    else if (currentMonth < 0) { currentMonth = 11; currentYear--; }
    renderCalendar();
}

// Inicia o app
carregarDadosDoBanco();