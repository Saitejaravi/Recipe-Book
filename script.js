// LocalStorage key
const STORAGE_KEY = 'recipes_v1';

// DOM
const nameInput = document.getElementById('name');
const ingredientsInput = document.getElementById('ingredients');
const stepsInput = document.getElementById('steps');
const imageInput = document.getElementById('image');
const addBtn = document.getElementById('addBtn');
const listArea = document.getElementById('listArea');
const preview = document.getElementById('preview');
const search = document.getElementById('search');
const clearAll = document.getElementById('clearAll');
const modalRoot = document.getElementById('modalRoot');

let recipes = loadRecipes();

// If no recipes, seed with a sample
if(!recipes || recipes.length === 0){
    recipes = [
    {
        id: genId(),
        name: 'Masala Paneer',
        ingredients: ['paneer','tomato','onion','garam masala'],
        steps: 'Sauté onions, add tomatoes, cook spices, add paneer and simmer.',
        image: '',
        createdAt: Date.now()
    }
    ];
    saveRecipes();
}

function genId(){return 'r_'+Math.random().toString(36).slice(2,9)}

function loadRecipes(){
    try{
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : []
    }catch(e){console.error('load error',e);return []}
}
function saveRecipes(){
    localStorage.setItem(STORAGE_KEY, JSON.stringify(recipes));
    renderList();
}

// image preview -> store base64
imageInput.addEventListener('change', ()=>{
    const file = imageInput.files && imageInput.files[0];
    if(!file){ preview.textContent = 'No image'; return }
    const reader = new FileReader();
    reader.onload = e=>{
    preview.innerHTML = '<img src="'+e.target.result+'" style="width:100%;height:100%;object-fit:cover;border-radius:6px" />'
    preview.dataset.img = e.target.result;
    }
    reader.readAsDataURL(file);
})

addBtn.addEventListener('click', ()=>{
    const name = nameInput.value.trim();
    const ingRaw = ingredientsInput.value.trim();
    const steps = stepsInput.value.trim();
    if(!name){ alert('Please enter recipe name'); return }
    if(!ingRaw){ alert('Please enter at least one ingredient'); return }
    if(!steps){ alert('Please provide preparation steps'); return }

    const ingredients = ingRaw.split(',').map(s=>s.trim()).filter(Boolean);
    const image = preview.dataset.img || '';

    const item = {id:genId(),name,ingredients,steps,image,createdAt:Date.now()}
    recipes.unshift(item);
    saveRecipes();
    clearForm();
})

function clearForm(){
    nameInput.value='';ingredientsInput.value='';stepsInput.value='';imageInput.value='';preview.dataset.img='';preview.textContent='No image';
}

function renderList(filter){
    const container = document.createElement('div');
    if(!recipes || recipes.length===0){
    container.innerHTML = '<div class="empty">No recipes. Add one to get started.</div>';
    listArea.innerHTML='';listArea.appendChild(container);return;
    }

    const q = (filter||'').toLowerCase();
    const filtered = recipes.filter(r=>{
    if(!q) return true;
    return r.name.toLowerCase().includes(q) || r.ingredients.join(' ').toLowerCase().includes(q) || r.steps.toLowerCase().includes(q)
    })

    if(filtered.length === 0){
    container.innerHTML = '<div class="empty">No recipes match your search.</div>';
    listArea.innerHTML='';listArea.appendChild(container);return;
    }

    const grid = document.createElement('div');grid.className='grid';
    filtered.forEach(r=>{
    const card = document.createElement('article');card.className='card';
    const imgHtml = r.image ? '<img src="'+r.image+'" alt="'+escapeHtml(r.name)+'"/>' : '<div style="width:100%;height:140px;border-radius:8px;display:flex;align-items:center;justify-content:center;color:var(--muted);background:linear-gradient(90deg,rgba(255,255,255,0.02),rgba(255,255,255,0.01))">No image</div>';
    card.innerHTML = `
        ${imgHtml}
        <div class="meta">
        <div>
            <div class="name">${escapeHtml(r.name)}</div>
            <div class="ingredients">${r.ingredients.slice(0,4).map(i=>escapeHtml(i)).join(', ')}${r.ingredients.length>4? '...' : ''}</div>
        </div>
        <div style="display:flex;flex-direction:column;align-items:flex-end;gap:8px">
            <button class="ghost" data-id="${r.id}" title="View">View</button>
            <button class="delete" data-id="${r.id}" title="Delete">✕</button>
        </div>
        </div>
    `;
    grid.appendChild(card);
    });

    listArea.innerHTML='';listArea.appendChild(grid);

    // attach listeners for view/delete
    listArea.querySelectorAll('button.ghost').forEach(b=>b.addEventListener('click', e=>{
    const id = e.currentTarget.dataset.id; openModal(id);
    }))
    listArea.querySelectorAll('button.delete').forEach(b=>b.addEventListener('click', e=>{
    const id = e.currentTarget.dataset.id; if(confirm('Delete this recipe?')){ recipes = recipes.filter(r=>r.id!==id); saveRecipes(); }
    }))
}

function openModal(id){
    const r = recipes.find(x=>x.id===id); if(!r) return;
    const backdrop = document.createElement('div');backdrop.className='modal-backdrop';
    const modal = document.createElement('div');modal.className='modal';

    modal.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center">
        <div style="font-weight:700">${escapeHtml(r.name)}</div>
        <div class="topbar-actions">
        <button class="ghost" id="shareBtn">Share</button>
        <button class="delete" id="delBtn">Delete</button>
        <button class="ghost" id="closeBtn">Close</button>
        </div>
    </div>
    ${r.image? '<img src="'+r.image+'" alt="'+escapeHtml(r.name)+'"/>' : ''}
    <div class="content">
        <div class="info">
        <div style="font-size:14px;color:var(--muted)">Ingredients</div>
        <div class="tags">${r.ingredients.map(i=>'<span class="tag">'+escapeHtml(i)+'</span>').join('')}</div>
        <div style="margin-top:10px;font-size:14px;color:var(--muted)">Preparation</div>
        <div style="margin-top:6px;line-height:1.5">${escapeHtml(r.steps).replace(/\n/g,'<br/>')}</div>
        </div>
    </div>
    `;

    backdrop.appendChild(modal);
    modalRoot.appendChild(backdrop);

    // handlers
    backdrop.addEventListener('click', (ev)=>{ if(ev.target === backdrop) { close(); } });
    modal.querySelector('#closeBtn').addEventListener('click', close);
    modal.querySelector('#delBtn').addEventListener('click', ()=>{ if(confirm('Delete this recipe?')){ recipes = recipes.filter(x=>x.id!==id); saveRecipes(); close(); }});
    modal.querySelector('#shareBtn').addEventListener('click', ()=>{
    // try Web Share if available
    if(navigator.share){
        const text = r.name+'\nIngredients: '+r.ingredients.join(', ')+"\n\n"+r.steps;
        navigator.share({title:r.name,text}).catch(()=>alert('Share cancelled'))
    }else{
        // fallback copy to clipboard
        navigator.clipboard && navigator.clipboard.writeText(r.name+'\nIngredients: '+r.ingredients.join(', ')+'\n\n'+r.steps).then(()=>alert('Recipe copied to clipboard'))
    }
    });

    function close(){ backdrop.remove(); renderList(search.value); }
}

// simple escape
function escapeHtml(s){ return String(s).replace(/[&<>\"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]}) }

// search
search.addEventListener('input', ()=>{ renderList(search.value); });

// clear all
clearAll.addEventListener('click', ()=>{
    if(confirm('Remove ALL recipes? This is permanent.')){ recipes=[]; saveRecipes(); }
})

// initial render
renderList();

// keyboard shortcut: Ctrl+K focus search
window.addEventListener('keydown', e=>{
    if((e.ctrlKey||e.metaKey) && e.key.toLowerCase()==='k'){ e.preventDefault(); search.focus(); }
})