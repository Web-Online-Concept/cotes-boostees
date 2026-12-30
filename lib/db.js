import { sql } from '@vercel/postgres';

export async function getPronos() {
  try {
    const { rows } = await sql`SELECT id, cb_number, to_char(date, 'YYYY-MM-DD') AS date, bookmaker, event, mise, cote, statut FROM pronos ORDER BY date DESC, cb_number DESC`;
    return rows;
  } catch (error) {
    console.error('Erreur getPronos:', error.message, error.stack);
    throw new Error(`Erreur lors de la recuperation des pronos: ${error.message}`);
  }
}

export async function createProno(data) {
  try {
    const { cb_number, date, bookmaker, event, mise, cote, statut } = data;
    
    // Conversion explicite en nombres
    const miseNum = Number(mise);
    const coteNum = Number(cote);
    
    
    const { rows } = await sql`
      INSERT INTO pronos (cb_number, date, bookmaker, event, mise, cote, statut)
      VALUES (${cb_number}, ${date}, ${bookmaker}, ${event || '-'}, ${miseNum}, ${coteNum}, ${statut})
      RETURNING *
    `;
    
    return rows[0];
  } catch (error) {
    console.error('Erreur createProno:', error.message, error.stack);
    console.error('Data recu:', data);
    throw new Error(`Erreur lors de la creation du prono: ${error.message}`);
  }
}

export async function updateProno(id, data) {
  try {
    const { cb_number, date, bookmaker, event, mise, cote, statut } = data;
    
    // Conversion explicite en nombres
    const miseNum = Number(mise);
    const coteNum = Number(cote);
    
    
    const { rows } = await sql`
      UPDATE pronos 
      SET cb_number = ${cb_number}, 
          date = ${date}, 
          bookmaker = ${bookmaker}, 
          event = ${event || '-'}, 
          mise = ${miseNum}, 
          cote = ${coteNum}, 
          statut = ${statut}
      WHERE id = ${id}
      RETURNING *
    `;
    
    return rows[0];
  } catch (error) {
    console.error('Erreur updateProno:', error.message, error.stack);
    throw new Error(`Erreur lors de la modification du prono: ${error.message}`);
  }
}

export async function deleteProno(id) {
  try {
    await sql`DELETE FROM pronos WHERE id = ${id}`;
    return { success: true };
  } catch (error) {
    console.error('Erreur deleteProno:', error.message, error.stack);
    throw new Error(`Erreur lors de la suppression du prono: ${error.message}`);
  }
}

export async function cbNumberExists(cb_number, excludeId = null) {
  try {
    let query;
    if (excludeId) {
      query = await sql`SELECT id FROM pronos WHERE cb_number = ${cb_number} AND id != ${excludeId}`;
    } else {
      query = await sql`SELECT id FROM pronos WHERE cb_number = ${cb_number}`;
    }
    return query.rows.length > 0;
  } catch (error) {
    console.error('Erreur cbNumberExists:', error.message, error.stack);
    throw new Error(`Erreur lors de la verification du numero CB: ${error.message}`);
  }
}