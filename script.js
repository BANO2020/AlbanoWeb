import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-app.js";
import { getFirestore, collection, addDoc, doc, updateDoc, deleteDoc, onSnapshot } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyAvckOAsAmnHcECWgnwc7KqrL7K33ADnAI",
  authDomain: "bano2-4cb05.firebaseapp.com",
  projectId: "bano2-4cb05",
  storageBucket: "bano2-4cb05.appspot.com",
  messagingSenderId: "640557925622",
  appId: "1:640557925622:web:b5ecd2485d444c2d2d18d7",
  measurementId: "G-YT3BV7FRKX"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

document.addEventListener('DOMContentLoaded', () => {
  const formContainer = document.getElementById('formContainer');
  const toggleForm = document.getElementById('toggleForm');
  const closeBtn = document.getElementById('closeForm');
  const backdrop = document.getElementById('modalBackdrop');
  const form = document.getElementById('teamForm');
  const output = document.getElementById('output');
  const filterSelect = document.getElementById('filterOperator');
  let editingDocId = null;

  // Mostrar modal
  toggleForm.addEventListener('click', () => {
    formContainer.classList.add('open');
    backdrop.classList.add('show');
  });

  // Cerrar modal
  const closeModal = () => {
    formContainer.classList.remove('open');
    backdrop.classList.remove('show');
    form.reset();
    editingDocId = null;
  };

  closeBtn.addEventListener('click', closeModal);
  backdrop.addEventListener('click', closeModal);

  // Guardar/editar
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const title = document.getElementById('title').value.trim();
    const link = document.getElementById('link').value.trim();
    const operator = document.getElementById('operator').value;
    const description = document.getElementById('description').value.trim();
    const imgFile = document.getElementById('image').files[0];

    try {
      let imageUrl = '';
      if (imgFile) {
        const reader = new FileReader();
        reader.onload = async evt => {
          imageUrl = evt.target.result;
          const data = { title, link, operator, description, imageUrl };
          if(editingDocId){
            await updateDoc(doc(db,'teams',editingDocId),data);
            editingDocId = null;
          } else {
            await addDoc(collection(db,'teams'),data);
          }
          closeModal();
        };
        reader.readAsDataURL(imgFile);
      } else {
        const data = { title, link, operator, description, imageUrl: '' };
        if(editingDocId){
          await updateDoc(doc(db,'teams',editingDocId),data);
          editingDocId = null;
        } else {
          await addDoc(collection(db,'teams'),data);
        }
        closeModal();
      }
    } catch(err){ console.error(err); alert('Error al guardar'); }
  });

  // Filtrar
  filterSelect.addEventListener('change', renderTeamsFiltered);

  // Escuchar cambios
  onSnapshot(collection(db,'teams'), snap => {
    let teams = [];
    snap.forEach(d=>teams.push({id:d.id,...d.data()}));
    renderTeams(teams);
  });

  function renderTeamsFiltered(){
    const sel = filterSelect.value;
    onSnapshot(collection(db,'teams'), snap => {
      let teams = [];
      snap.forEach(d=>teams.push({id:d.id,...d.data()}));
      if(sel) teams = teams.filter(t=>t.operator===sel);
      renderTeams(teams);
    });
  }

  function renderTeams(teams){
    output.innerHTML = '';
    const grouped = {};
    teams.forEach(t=> (grouped[t.operator] = grouped[t.operator]||[]).push(t));
    const ops = Object.keys(grouped).filter(o=>'OTRA'!==o).sort((a,b)=>a.localeCompare(b));
    if(grouped['OTRA']) ops.push('OTRA');

    ops.forEach(op=>{
      const section = document.createElement('div');
      section.classList.add('section',`operator-${op.toLowerCase().replace(/\s+/g,'-')}`);
      section.innerHTML = `<h2>${op}</h2><div class="section-content"></div>`;
      const containerSec = section.querySelector('.section-content');

      grouped[op].forEach(team=>{
        const card = document.createElement('div'); card.classList.add('team-card');
        if(team.imageUrl) card.style.backgroundImage = `url(${team.imageUrl})`;

        const header = document.createElement('div'); header.classList.add('team-header');
        const a = document.createElement('a'); a.href=team.link; a.target="_blank"; a.textContent=team.title;
        header.appendChild(a); card.appendChild(header);

        const desc = document.createElement('div'); desc.classList.add('team-description'); desc.textContent=team.description||''; card.appendChild(desc);

        const actions = document.createElement('div'); actions.classList.add('actions');
        const editBtn = document.createElement('button'); editBtn.classList.add('edit'); editBtn.textContent='✏️';
        editBtn.onclick=()=>{
          document.getElementById('title').value=team.title;
          document.getElementById('link').value=team.link;
          document.getElementById('description').value=team.description;
          document.getElementById('operator').value=team.operator;
          editingDocId = team.id;
          formContainer.classList.add('open');
          backdrop.classList.add('show');
        };
        const delBtn = document.createElement('button'); delBtn.classList.add('delete'); delBtn.textContent='🗑️';
        delBtn.onclick=async()=>{ if(confirm('¿Eliminar este equipo?')) await deleteDoc(doc(db,'teams',team.id)); };
        actions.appendChild(editBtn); actions.appendChild(delBtn); card.appendChild(actions);

        containerSec.appendChild(card);
      });

      output.appendChild(section);
    });
  }
});
