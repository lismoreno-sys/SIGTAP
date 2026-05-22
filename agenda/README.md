# Agenda de Compromissos

Aplicação web estática para **acesso à agenda e marcação de compromissos**.

## Funcionalidades

- Calendário mensal com navegação (anterior, próximo, hoje)
- Criar, editar e excluir compromissos
- Campos: título, data, hora de início/fim, tipo (consulta, exame, procedimento, retorno, outro) e observações
- Detecção de conflitos de horário no mesmo dia
- Persistência local em `localStorage` do navegador
- Indicadores visuais por dia (pontos coloridos) e destaque do dia atual

## Como executar

Por ser uma aplicação 100% client-side, basta abrir o arquivo `index.html` em um navegador moderno, ou servir o diretório com qualquer servidor estático:

```bash
# A partir da raiz do repositório
cd agenda
python3 -m http.server 8000
# Acesse http://localhost:8000
```

## Arquivos

- `index.html` — estrutura da página
- `styles.css` — estilos
- `app.js` — lógica do calendário e CRUD de compromissos

## Armazenamento

Os dados são salvos em `localStorage` sob a chave `sigtap.agenda.appointments.v1`. Para limpar, use o console do navegador:

```js
localStorage.removeItem('sigtap.agenda.appointments.v1');
```
