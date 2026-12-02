// Package palettes guarda las paletas de colores de la materia y cuál está activa.
package palettes

import (
	"context"
	"errors"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

var ErrNotFound = errors.New("paleta no encontrada")

// Roles de color que define una paleta. Deben coincidir con COLOR_ROLES del frontend.
var Roles = []string{"primary", "secondary", "accent", "highlight", "background", "text"}

type Colors map[string]string

type Palette struct {
	ID        int64     `json:"id"`
	Name      string    `json:"name"`
	Colors    Colors    `json:"colors"`
	IsActive  bool      `json:"isActive"`
	CreatedAt time.Time `json:"createdAt"`
	UpdatedAt time.Time `json:"updatedAt"`
}

type Repository struct {
	pool *pgxpool.Pool
}

func NewRepository(pool *pgxpool.Pool) *Repository {
	return &Repository{pool: pool}
}

const columns = `id, name, colors, is_active, created_at, updated_at`

func scan(row pgx.Row) (*Palette, error) {
	var p Palette
	err := row.Scan(&p.ID, &p.Name, &p.Colors, &p.IsActive, &p.CreatedAt, &p.UpdatedAt)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, ErrNotFound
	}
	if err != nil {
		return nil, err
	}
	return &p, nil
}

// List devuelve todas las paletas, las más recientes primero.
func (r *Repository) List(ctx context.Context) ([]Palette, error) {
	rows, err := r.pool.Query(ctx, `SELECT `+columns+` FROM palettes ORDER BY updated_at DESC`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	list := []Palette{}
	for rows.Next() {
		p, err := scan(rows)
		if err != nil {
			return nil, err
		}
		list = append(list, *p)
	}
	return list, rows.Err()
}

// Active devuelve la paleta activa, o ErrNotFound si el sitio usa la original.
func (r *Repository) Active(ctx context.Context) (*Palette, error) {
	return scan(r.pool.QueryRow(ctx, `SELECT `+columns+` FROM palettes WHERE is_active`))
}

// Upsert crea la paleta o, si ya existe una con ese nombre, reemplaza sus colores.
// Devuelve también si se creó (true) o se actualizó (false).
func (r *Repository) Upsert(ctx context.Context, name string, colors Colors) (*Palette, bool, error) {
	var created bool
	p := &Palette{}
	err := r.pool.QueryRow(ctx, `
		INSERT INTO palettes (name, colors) VALUES ($1, $2)
		ON CONFLICT (LOWER(name)) DO UPDATE
			SET name = EXCLUDED.name, colors = EXCLUDED.colors, updated_at = NOW()
		RETURNING `+columns+`, (xmax = 0)`,
		name, colors,
	).Scan(&p.ID, &p.Name, &p.Colors, &p.IsActive, &p.CreatedAt, &p.UpdatedAt, &created)
	if err != nil {
		return nil, false, err
	}
	return p, created, nil
}

func (r *Repository) Delete(ctx context.Context, id int64) error {
	tag, err := r.pool.Exec(ctx, `DELETE FROM palettes WHERE id = $1`, id)
	if err != nil {
		return err
	}
	if tag.RowsAffected() == 0 {
		return ErrNotFound
	}
	return nil
}

// Activate marca la paleta como la del sitio y desactiva la anterior, en una transacción.
func (r *Repository) Activate(ctx context.Context, id int64) (*Palette, error) {
	tx, err := r.pool.Begin(ctx)
	if err != nil {
		return nil, err
	}
	defer tx.Rollback(ctx)

	if _, err := tx.Exec(ctx, `UPDATE palettes SET is_active = FALSE WHERE is_active AND id <> $1`, id); err != nil {
		return nil, err
	}
	p, err := scan(tx.QueryRow(ctx,
		`UPDATE palettes SET is_active = TRUE WHERE id = $1 RETURNING `+columns, id))
	if err != nil {
		return nil, err
	}
	return p, tx.Commit(ctx)
}

// Deactivate vuelve a la paleta original del sitio.
func (r *Repository) Deactivate(ctx context.Context) error {
	_, err := r.pool.Exec(ctx, `UPDATE palettes SET is_active = FALSE WHERE is_active`)
	return err
}
