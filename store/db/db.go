package db

import (
	"github.com/pkg/errors"

	"github.com/Rtujjmk/-/internal/profile"
	"github.com/Rtujjmk/-/store"
	"github.com/Rtujjmk/-/store/db/mysql"
	"github.com/Rtujjmk/-/store/db/postgres"
	"github.com/Rtujjmk/-/store/db/sqlite"
)

// NewDBDriver creates new db driver based on profile.
func NewDBDriver(profile *profile.Profile) (store.Driver, error) {
	var driver store.Driver
	var err error

	switch profile.Driver {
	case "sqlite":
		driver, err = sqlite.NewDB(profile)
	case "mysql":
		driver, err = mysql.NewDB(profile)
	case "postgres":
		driver, err = postgres.NewDB(profile)
	default:
		return nil, errors.New("unknown db driver")
	}
	if err != nil {
		return nil, errors.Wrap(err, "failed to create db driver")
	}
	return driver, nil
}
