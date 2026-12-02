package palettes

import (
	"errors"
	"net/http"
	"regexp"
	"strconv"
	"strings"

	"github.com/gin-gonic/gin"
)

var hexColor = regexp.MustCompile(`^#[0-9a-fA-F]{6}$`)

type Handler struct {
	repo *Repository
}

func NewHandler(repo *Repository) *Handler {
	return &Handler{repo: repo}
}

type saveRequest struct {
	Name   string `json:"name"   binding:"required,max=60"`
	Colors Colors `json:"colors" binding:"required"`
}

// Active es pública: todos los visitantes necesitan los colores del sitio.
// Responde {"palette": null} cuando se usa la paleta original.
func (h *Handler) Active(c *gin.Context) {
	p, err := h.repo.Active(c.Request.Context())
	if errors.Is(err, ErrNotFound) {
		c.JSON(http.StatusOK, gin.H{"palette": nil})
		return
	}
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "No se pudo cargar la paleta del sitio"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"palette": p})
}

func (h *Handler) List(c *gin.Context) {
	list, err := h.repo.List(c.Request.Context())
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "No se pudieron cargar las paletas"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"palettes": list})
}

// Save crea o reemplaza (por nombre) una paleta.
func (h *Handler) Save(c *gin.Context) {
	var req saveRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Datos de la paleta inválidos"})
		return
	}
	name := strings.TrimSpace(req.Name)
	if name == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Escribe un nombre para la paleta"})
		return
	}
	colors := Colors{}
	for _, role := range Roles {
		v := req.Colors[role]
		if !hexColor.MatchString(v) {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Color inválido para «" + role + "»"})
			return
		}
		colors[role] = strings.ToLower(v)
	}

	p, created, err := h.repo.Upsert(c.Request.Context(), name, colors)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "No se pudo guardar la paleta"})
		return
	}
	status := http.StatusOK
	if created {
		status = http.StatusCreated
	}
	c.JSON(status, gin.H{"palette": p, "created": created})
}

func (h *Handler) Delete(c *gin.Context) {
	id, ok := parseID(c)
	if !ok {
		return
	}
	err := h.repo.Delete(c.Request.Context(), id)
	if errors.Is(err, ErrNotFound) {
		c.JSON(http.StatusNotFound, gin.H{"error": "La paleta no existe"})
		return
	}
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "No se pudo eliminar la paleta"})
		return
	}
	c.Status(http.StatusNoContent)
}

func (h *Handler) Activate(c *gin.Context) {
	id, ok := parseID(c)
	if !ok {
		return
	}
	p, err := h.repo.Activate(c.Request.Context(), id)
	if errors.Is(err, ErrNotFound) {
		c.JSON(http.StatusNotFound, gin.H{"error": "La paleta no existe"})
		return
	}
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "No se pudo aplicar la paleta"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"palette": p})
}

func (h *Handler) Deactivate(c *gin.Context) {
	if err := h.repo.Deactivate(c.Request.Context()); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "No se pudo restablecer la paleta original"})
		return
	}
	c.Status(http.StatusNoContent)
}

func parseID(c *gin.Context) (int64, bool) {
	id, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil || id <= 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Identificador inválido"})
		return 0, false
	}
	return id, true
}
